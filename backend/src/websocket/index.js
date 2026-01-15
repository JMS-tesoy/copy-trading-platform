/**
 * WebSocket Service
 * Real-time communication for signal broadcasting
 */

const WebSocket = require('ws');
const config = require('../config');
const prisma = require('../config/database');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.connections = new Map(); // mtAccountId -> WebSocket
    this.heartbeatInterval = null;
  }

  /**
   * Initialize WebSocket server
   */
  init(server) {
    this.wss = new WebSocket.Server({
      server,
      path: '/ws',
    });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req);
    });

    // Start heartbeat
    this.startHeartbeat();

    console.log('WebSocket server initialized');
  }

  /**
   * Handle new connection
   */
  async handleConnection(ws, req) {
    console.log('New WebSocket connection');

    ws.isAlive = true;
    ws.mtAccountId = null;

    // Handle pong (heartbeat response)
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    // Handle incoming messages
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data);
        await this.handleMessage(ws, message);
      } catch (error) {
        console.error('WebSocket message error:', error);
        ws.send(JSON.stringify({ type: 'ERROR', error: error.message }));
      }
    });

    // Handle close
    ws.on('close', () => {
      this.handleDisconnect(ws);
    });

    // Handle error
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  /**
   * Handle incoming message
   */
  async handleMessage(ws, message) {
    const { type, data } = message;

    switch (type) {
      case 'AUTH':
        await this.handleAuth(ws, data);
        break;

      case 'PING':
        ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        break;

      case 'EXECUTION_REPORT':
        await this.handleExecutionReport(ws, data);
        break;

      case 'CLOSE_REPORT':
        await this.handleCloseReport(ws, data);
        break;

      case 'ACCOUNT_UPDATE':
        await this.handleAccountUpdate(ws, data);
        break;

      default:
        ws.send(JSON.stringify({ type: 'ERROR', error: 'Unknown message type' }));
    }
  }

  /**
   * Authenticate EA connection
   */
  async handleAuth(ws, data) {
    const { apiToken } = data;

    if (!apiToken) {
      ws.send(JSON.stringify({ type: 'AUTH_FAILED', error: 'API token required' }));
      return;
    }

    // Find MT account by API token
    const mtAccount = await prisma.mtAccount.findUnique({
      where: { apiToken },
      include: {
        user: { select: { id: true, status: true } },
      },
    });

    if (!mtAccount) {
      ws.send(JSON.stringify({ type: 'AUTH_FAILED', error: 'Invalid API token' }));
      return;
    }

    if (!mtAccount.isActive || mtAccount.user.status === 'SUSPENDED') {
      ws.send(JSON.stringify({ type: 'AUTH_FAILED', error: 'Account deactivated' }));
      return;
    }

    // Store connection
    ws.mtAccountId = mtAccount.id;
    ws.isMaster = mtAccount.isMaster;
    this.connections.set(mtAccount.id, ws);

    // Update last sync
    await prisma.mtAccount.update({
      where: { id: mtAccount.id },
      data: { lastSyncAt: new Date() },
    });

    ws.send(JSON.stringify({
      type: 'AUTH_SUCCESS',
      data: {
        accountId: mtAccount.id,
        accountNumber: mtAccount.accountNumber,
        isMaster: mtAccount.isMaster,
      },
    }));

    console.log(`EA authenticated: ${mtAccount.accountNumber} (${mtAccount.isMaster ? 'Master' : 'Follower'})`);
  }

  /**
   * Handle execution report from follower EA
   */
  async handleExecutionReport(ws, data) {
    if (!ws.mtAccountId) {
      ws.send(JSON.stringify({ type: 'ERROR', error: 'Not authenticated' }));
      return;
    }

    const { copiedTradeId, ticket, executedLot, entryPrice, errorMessage } = data;

    // Use signal service to process
    const signalService = require('./signalService');
    await signalService.reportExecution(copiedTradeId, {
      ticket,
      executedLot,
      entryPrice,
      errorMessage,
    });

    ws.send(JSON.stringify({
      type: 'EXECUTION_ACK',
      data: { copiedTradeId, success: !errorMessage },
    }));
  }

  /**
   * Handle close report from follower EA
   */
  async handleCloseReport(ws, data) {
    if (!ws.mtAccountId) {
      ws.send(JSON.stringify({ type: 'ERROR', error: 'Not authenticated' }));
      return;
    }

    const { copiedTradeId, exitPrice, profit, commission, swap } = data;

    const signalService = require('./signalService');
    await signalService.reportClose(copiedTradeId, {
      exitPrice,
      profit,
      commission,
      swap,
    });

    ws.send(JSON.stringify({
      type: 'CLOSE_ACK',
      data: { copiedTradeId },
    }));
  }

  /**
   * Handle account update from EA
   */
  async handleAccountUpdate(ws, data) {
    if (!ws.mtAccountId) {
      ws.send(JSON.stringify({ type: 'ERROR', error: 'Not authenticated' }));
      return;
    }

    const { balance, equity } = data;

    await prisma.mtAccount.update({
      where: { id: ws.mtAccountId },
      data: {
        balance,
        equity,
        lastSyncAt: new Date(),
      },
    });
  }

  /**
   * Send message to specific MT account
   */
  async sendToMtAccount(mtAccountId, message) {
    const ws = this.connections.get(mtAccountId);

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
      return true;
    }

    return false;
  }

  /**
   * Broadcast to all connected followers of a master
   */
  async broadcastToFollowers(masterProfileId, message) {
    // Get all active subscriptions for this master
    const subscriptions = await prisma.subscription.findMany({
      where: {
        masterProfileId,
        status: 'ACTIVE',
      },
      select: { followerAccountId: true },
    });

    let sentCount = 0;
    for (const sub of subscriptions) {
      const sent = await this.sendToMtAccount(sub.followerAccountId, message);
      if (sent) sentCount++;
    }

    return sentCount;
  }

  /**
   * Handle disconnect
   */
  handleDisconnect(ws) {
    if (ws.mtAccountId) {
      this.connections.delete(ws.mtAccountId);
      console.log(`EA disconnected: ${ws.mtAccountId}`);
    }
  }

  /**
   * Start heartbeat interval
   */
  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      this.wss.clients.forEach((ws) => {
        if (!ws.isAlive) {
          this.handleDisconnect(ws);
          return ws.terminate();
        }

        ws.isAlive = false;
        ws.ping();
      });
    }, config.ws.heartbeatInterval);
  }

  /**
   * Get connection stats
   */
  getStats() {
    let masters = 0;
    let followers = 0;

    this.connections.forEach((ws) => {
      if (ws.isMaster) masters++;
      else followers++;
    });

    return {
      total: this.connections.size,
      masters,
      followers,
    };
  }

  /**
   * Shutdown
   */
  shutdown() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    if (this.wss) {
      this.wss.clients.forEach((ws) => {
        ws.close();
      });
      this.wss.close();
    }
  }
}

module.exports = new WebSocketService();
