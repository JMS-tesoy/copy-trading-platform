/**
 * Signal Service
 * Core copy trading logic - receives signals from masters, distributes to followers
 */

const prisma = require('../config/database');
const config = require('../config');

class SignalService {
  constructor() {
    // WebSocket connections will be set by websocket service
    this.wsService = null;
  }

  /**
   * Set WebSocket service reference
   */
  setWebSocketService(wsService) {
    this.wsService = wsService;
  }

  /**
   * Process incoming signal from Master EA
   */
  async processSignal(masterAccountId, signalData) {
    const {
      ticket,
      symbol,
      action,
      orderType,
      lotSize,
      entryPrice,
      stopLoss,
      takeProfit,
      closePrice,
      comment,
      magicNumber,
    } = signalData;

    // Validate master account
    const masterAccount = await prisma.mtAccount.findUnique({
      where: { id: masterAccountId },
      include: {
        masterProfile: true,
      },
    });

    if (!masterAccount || !masterAccount.isMaster) {
      throw new Error('Invalid master account');
    }

    // Check if this is a close signal for existing position
    if (action === 'CLOSE') {
      return this.processCloseSignal(masterAccountId, ticket, closePrice);
    }

    // Check if this is a modify signal
    if (action === 'MODIFY') {
      return this.processModifySignal(masterAccountId, ticket, { stopLoss, takeProfit });
    }

    // Create new signal
    const signal = await prisma.signal.create({
      data: {
        masterAccountId,
        ticket: String(ticket),
        symbol,
        action,
        orderType,
        lotSize,
        entryPrice,
        stopLoss,
        takeProfit,
        comment,
        magicNumber,
        status: 'BROADCASTING',
      },
    });

    // Get active subscriptions for this master
    const subscriptions = await this.getActiveSubscriptions(masterAccount.masterProfile.id);

    // Create pending copied trades for each subscriber
    const copiedTrades = await this.createPendingCopiedTrades(signal, subscriptions);

    // Broadcast to followers via WebSocket
    if (this.wsService) {
      await this.broadcastSignalToFollowers(signal, copiedTrades);
    }

    // Update signal status
    await prisma.signal.update({
      where: { id: signal.id },
      data: { status: 'COMPLETED' },
    });

    // Log for audit
    await this.logSignalActivity('SIGNAL_CREATED', signal.id, {
      masterAccountId,
      symbol,
      action,
      subscriberCount: subscriptions.length,
    });

    return {
      signalId: signal.id,
      broadcastCount: copiedTrades.length,
    };
  }

  /**
   * Process close signal from master
   */
  async processCloseSignal(masterAccountId, ticket, closePrice) {
    // Find the original signal
    const signal = await prisma.signal.findFirst({
      where: {
        masterAccountId,
        ticket: String(ticket),
        action: { in: ['BUY', 'SELL'] },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!signal) {
      throw new Error('Original signal not found');
    }

    // Update signal with close info
    await prisma.signal.update({
      where: { id: signal.id },
      data: {
        closePrice,
        closedAt: new Date(),
      },
    });

    // Create close signal
    const closeSignal = await prisma.signal.create({
      data: {
        masterAccountId,
        ticket: `${ticket}_CLOSE`,
        symbol: signal.symbol,
        action: 'CLOSE',
        lotSize: signal.lotSize,
        entryPrice: signal.entryPrice,
        closePrice,
        status: 'BROADCASTING',
      },
    });

    // Get all open copied trades for this signal
    const openCopiedTrades = await prisma.copiedTrade.findMany({
      where: {
        signalId: signal.id,
        status: 'EXECUTED',
      },
      include: {
        subscription: true,
        followerAccount: true,
      },
    });

    // Broadcast close command to followers
    if (this.wsService) {
      for (const trade of openCopiedTrades) {
        await this.wsService.sendToMtAccount(trade.followerAccountId, {
          type: 'CLOSE_SIGNAL',
          data: {
            signalId: closeSignal.id,
            originalSignalId: signal.id,
            ticket: trade.ticket,
            symbol: signal.symbol,
          },
        });
      }
    }

    await prisma.signal.update({
      where: { id: closeSignal.id },
      data: { status: 'COMPLETED' },
    });

    return {
      signalId: closeSignal.id,
      closedTrades: openCopiedTrades.length,
    };
  }

  /**
   * Process modify signal (SL/TP update)
   */
  async processModifySignal(masterAccountId, ticket, { stopLoss, takeProfit }) {
    const signal = await prisma.signal.findFirst({
      where: {
        masterAccountId,
        ticket: String(ticket),
        closedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!signal) {
      throw new Error('Signal not found');
    }

    // Update signal
    await prisma.signal.update({
      where: { id: signal.id },
      data: { stopLoss, takeProfit },
    });

    // Get all executed copied trades
    const copiedTrades = await prisma.copiedTrade.findMany({
      where: {
        signalId: signal.id,
        status: 'EXECUTED',
      },
      include: {
        subscription: true,
      },
    });

    // Broadcast modify command
    if (this.wsService) {
      for (const trade of copiedTrades) {
        // Only modify if subscription allows
        const { copyStopLoss, copyTakeProfit } = trade.subscription;

        await this.wsService.sendToMtAccount(trade.followerAccountId, {
          type: 'MODIFY_SIGNAL',
          data: {
            signalId: signal.id,
            ticket: trade.ticket,
            stopLoss: copyStopLoss ? stopLoss : null,
            takeProfit: copyTakeProfit ? takeProfit : null,
          },
        });
      }
    }

    return { modified: copiedTrades.length };
  }

  /**
   * Get active subscriptions for a master
   */
  async getActiveSubscriptions(masterProfileId) {
    return prisma.subscription.findMany({
      where: {
        masterProfileId,
        status: 'ACTIVE',
      },
      include: {
        followerAccount: true,
        follower: true,
      },
    });
  }

  /**
   * Create pending copied trades for subscribers
   */
  async createPendingCopiedTrades(signal, subscriptions) {
    const copiedTrades = [];

    for (const subscription of subscriptions) {
      // Check symbol filters
      if (!this.isSymbolAllowed(signal.symbol, subscription)) {
        continue;
      }

      // Check max open trades
      const openTrades = await this.getOpenTradesCount(subscription.followerAccountId);
      if (openTrades >= subscription.maxOpenTrades) {
        continue;
      }

      // Calculate lot size for follower
      const calculatedLot = this.calculateFollowerLotSize(signal.lotSize, subscription);

      const copiedTrade = await prisma.copiedTrade.create({
        data: {
          signalId: signal.id,
          subscriptionId: subscription.id,
          followerAccountId: subscription.followerAccountId,
          status: 'PENDING',
        },
      });

      copiedTrades.push({
        ...copiedTrade,
        subscription,
        calculatedLot,
      });
    }

    return copiedTrades;
  }

  /**
   * Check if symbol is allowed by subscription filters
   */
  isSymbolAllowed(symbol, subscription) {
    const { allowedSymbols, blockedSymbols } = subscription;

    // Check blocked first
    if (blockedSymbols.length > 0 && blockedSymbols.includes(symbol)) {
      return false;
    }

    // If allowed list exists, symbol must be in it
    if (allowedSymbols.length > 0 && !allowedSymbols.includes(symbol)) {
      return false;
    }

    return true;
  }

  /**
   * Calculate lot size for follower based on subscription settings
   */
  calculateFollowerLotSize(masterLot, subscription) {
    const { lotMultiplier, maxLotSize } = subscription;

    let calculatedLot = Number(masterLot) * Number(lotMultiplier);

    // Cap at max lot size
    if (calculatedLot > Number(maxLotSize)) {
      calculatedLot = Number(maxLotSize);
    }

    // Round to 2 decimal places
    return Math.round(calculatedLot * 100) / 100;
  }

  /**
   * Get count of open trades for an MT account
   */
  async getOpenTradesCount(mtAccountId) {
    return prisma.copiedTrade.count({
      where: {
        followerAccountId: mtAccountId,
        status: 'EXECUTED',
      },
    });
  }

  /**
   * Broadcast signal to follower EAs
   */
  async broadcastSignalToFollowers(signal, copiedTrades) {
    for (const trade of copiedTrades) {
      const message = {
        type: 'NEW_SIGNAL',
        data: {
          signalId: signal.id,
          copiedTradeId: trade.id,
          symbol: signal.symbol,
          action: signal.action,
          orderType: signal.orderType,
          lotSize: trade.calculatedLot,
          entryPrice: signal.entryPrice,
          stopLoss: trade.subscription.copyStopLoss ? signal.stopLoss : null,
          takeProfit: trade.subscription.copyTakeProfit ? signal.takeProfit : null,
        },
      };

      await this.wsService.sendToMtAccount(trade.followerAccountId, message);

      // Small delay between broadcasts
      await this.delay(config.signal.broadcastDelayMs);
    }
  }

  /**
   * Report trade execution from Follower EA
   */
  async reportExecution(copiedTradeId, executionData) {
    const { ticket, executedLot, entryPrice, errorMessage } = executionData;

    const copiedTrade = await prisma.copiedTrade.findUnique({
      where: { id: copiedTradeId },
    });

    if (!copiedTrade) {
      throw new Error('Copied trade not found');
    }

    if (errorMessage) {
      // Execution failed
      await prisma.copiedTrade.update({
        where: { id: copiedTradeId },
        data: {
          status: 'FAILED',
          errorMessage,
          updatedAt: new Date(),
        },
      });

      return { success: false, error: errorMessage };
    }

    // Execution successful
    await prisma.copiedTrade.update({
      where: { id: copiedTradeId },
      data: {
        ticket: String(ticket),
        executedLot,
        entryPrice,
        status: 'EXECUTED',
        executedAt: new Date(),
        updatedAt: new Date(),
      },
    });

    // Update subscription stats
    await prisma.subscription.update({
      where: { id: copiedTrade.subscriptionId },
      data: {
        totalTrades: { increment: 1 },
      },
    });

    return { success: true };
  }

  /**
   * Report trade close from Follower EA
   */
  async reportClose(copiedTradeId, closeData) {
    const { exitPrice, profit, commission, swap } = closeData;

    const copiedTrade = await prisma.copiedTrade.update({
      where: { id: copiedTradeId },
      data: {
        exitPrice,
        profit,
        commission,
        swap,
        status: 'CLOSED',
        closedAt: new Date(),
        updatedAt: new Date(),
      },
    });

    // Update subscription profit
    await prisma.subscription.update({
      where: { id: copiedTrade.subscriptionId },
      data: {
        totalProfit: { increment: profit || 0 },
      },
    });

    return { success: true };
  }

  /**
   * Get pending signals for a follower account (polling endpoint)
   */
  async getPendingSignals(followerAccountId) {
    const pendingTrades = await prisma.copiedTrade.findMany({
      where: {
        followerAccountId,
        status: 'PENDING',
        createdAt: {
          // Only return signals from the last minute
          gte: new Date(Date.now() - config.signal.maxAgeSeconds * 1000),
        },
      },
      include: {
        signal: true,
        subscription: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    return pendingTrades.map((trade) => ({
      copiedTradeId: trade.id,
      signalId: trade.signal.id,
      symbol: trade.signal.symbol,
      action: trade.signal.action,
      orderType: trade.signal.orderType,
      lotSize: this.calculateFollowerLotSize(trade.signal.lotSize, trade.subscription),
      entryPrice: trade.signal.entryPrice,
      stopLoss: trade.subscription.copyStopLoss ? trade.signal.stopLoss : null,
      takeProfit: trade.subscription.copyTakeProfit ? trade.signal.takeProfit : null,
      timestamp: trade.createdAt,
    }));
  }

  /**
   * Log signal activity for audit
   */
  async logSignalActivity(action, entityId, details) {
    await prisma.auditLog.create({
      data: {
        action,
        entityType: 'Signal',
        entityId,
        details,
      },
    });
  }

  /**
   * Utility: delay
   */
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = new SignalService();
