/**
 * Signal Controller
 * Handles signal-related HTTP requests from Master/Follower EAs
 */

const { body, validationResult } = require('express-validator');
const signalService = require('../services/signalService');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

// Minimum required EA version
const MIN_EA_VERSION = '1.0.0';
const CURRENT_EA_VERSION = '1.0.3';

/**
 * Compare semantic versions
 */
function compareVersions(v1, v2) {
  const parts1 = v1.split('.').map(Number);
  const parts2 = v2.split('.').map(Number);
  
  for (let i = 0; i < Math.max(parts1.length, parts2.length); i++) {
    const p1 = parts1[i] || 0;
    const p2 = parts2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
}

/**
 * Validate License
 * Verifies API token, account binding, and EA version
 * POST /api/signals/validate-license
 */
const validateLicense = asyncHandler(async (req, res) => {
  const prisma = require('../config/database');
  const { accountNumber, broker, server, eaVersion, eaBuild, fingerprint, platform } = req.body;
  
  // Get EA version from headers (fallback to body)
  const headerVersion = req.headers['x-ea-version'] || eaVersion || '0.0.0';
  const headerBuild = req.headers['x-ea-build'] || eaBuild;
  const headerAccount = req.headers['x-account-login'] || accountNumber;
  const headerBroker = req.headers['x-account-broker'] || broker;
  
  // Check EA version
  if (headerVersion && compareVersions(headerVersion, MIN_EA_VERSION) < 0) {
    return res.status(426).json({
      success: false,
      valid: false,
      error: 'EA version outdated',
      code: 'VERSION_OUTDATED',
      minVersion: MIN_EA_VERSION,
      currentVersion: CURRENT_EA_VERSION
    });
  }
  
  // mtAccount is already verified by middleware
  const account = req.mtAccount;
  
  // Verify account number matches
  if (String(account.accountNumber) !== String(headerAccount)) {
    console.warn(`[License] Account mismatch: Token for ${account.accountNumber}, request for ${headerAccount}`);
    return res.status(403).json({
      success: false,
      valid: false,
      error: 'Account number mismatch',
      code: 'ACCOUNT_MISMATCH'
    });
  }
  
  // Check if account is banned
  if (account.isBanned) {
    return res.status(403).json({
      success: false,
      valid: false,
      banned: true,
      error: 'Account has been suspended',
      code: 'ACCOUNT_BANNED'
    });
  }
  
  // Get user for subscription check
  const user = await prisma.user.findUnique({
    where: { id: account.userId }
  });
  
  // Check subscription expiry (if field exists and has value)
  if (user.subscriptionExpiry && new Date(user.subscriptionExpiry) < new Date()) {
    return res.status(403).json({
      success: false,
      valid: false,
      expired: true,
      error: 'Subscription expired',
      code: 'SUBSCRIPTION_EXPIRED',
      expiryDate: user.subscriptionExpiry
    });
  }
  
  // Update last seen and fingerprint
  await prisma.mTAccount.update({
    where: { id: account.id },
    data: {
      lastSyncAt: new Date(),
      // Store additional info in metadata or dedicated fields if schema supports
    }
  });
  
  // Log successful validation
  console.log(`[License] Validated: Account ${headerAccount}, User ${account.userId}, EA v${headerVersion}`);
  
  res.json({
    success: true,
    valid: true,
    accountNumber: account.accountNumber,
    broker: account.broker,
    isMaster: account.isMaster,
    expiryDate: user.subscriptionExpiry || null,
    features: {
      copyTrading: true,
      signals: account.isMaster,
      maxFollowers: account.isMaster ? 50 : 0
    }
  });
});

/**
 * Validation rules for new signal
 */
const signalValidation = [
  body('ticket').notEmpty().withMessage('Ticket required'),
  body('symbol').notEmpty().withMessage('Symbol required'),
  body('action').isIn(['BUY', 'SELL', 'BUY_LIMIT', 'BUY_STOP', 'SELL_LIMIT', 'SELL_STOP', 'CLOSE', 'MODIFY'])
    .withMessage('Invalid action'),
  body('lotSize').isFloat({ min: 0.01 }).withMessage('Valid lot size required'),
  body('entryPrice').isFloat({ min: 0 }).withMessage('Valid entry price required'),
  body('stopLoss').optional().isFloat({ min: 0 }),
  body('takeProfit').optional().isFloat({ min: 0 }),
];

/**
 * Receive signal from Master EA
 * POST /api/signals
 * Auth: X-API-Token (MT Account)
 */
const receiveSignal = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, 'Validation failed', 'VALIDATION_ERROR');
  }

  // Verify this is a master account
  if (!req.mtAccount.isMaster) {
    throw new ApiError(403, 'Only master accounts can send signals', 'NOT_MASTER');
  }

  const result = await signalService.processSignal(req.mtAccount.id, req.body);

  res.status(201).json({
    success: true,
    data: result,
  });
});

/**
 * Get pending signals for Follower EA (polling)
 * GET /api/signals/pending
 * Auth: X-API-Token (MT Account)
 */
const getPendingSignals = asyncHandler(async (req, res) => {
  const signals = await signalService.getPendingSignals(req.mtAccount.id);

  res.json({
    success: true,
    data: { signals },
  });
});

/**
 * Report trade execution from Follower EA
 * POST /api/signals/:copiedTradeId/executed
 * Auth: X-API-Token (MT Account)
 */
const reportExecution = asyncHandler(async (req, res) => {
  const { copiedTradeId } = req.params;
  const { ticket, executedLot, entryPrice, errorMessage } = req.body;

  const result = await signalService.reportExecution(copiedTradeId, {
    ticket,
    executedLot,
    entryPrice,
    errorMessage,
  });

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Report trade close from Follower EA
 * POST /api/signals/:copiedTradeId/closed
 * Auth: X-API-Token (MT Account)
 */
const reportClose = asyncHandler(async (req, res) => {
  const { copiedTradeId } = req.params;
  const { exitPrice, profit, commission, swap } = req.body;

  const result = await signalService.reportClose(copiedTradeId, {
    exitPrice,
    profit,
    commission,
    swap,
  });

  res.json({
    success: true,
    data: result,
  });
});

/**
 * Update MT account stats (balance, equity)
 * POST /api/signals/account-update
 * Auth: X-API-Token (MT Account)
 */
const updateAccountStats = asyncHandler(async (req, res) => {
  const { balance, equity } = req.body;

  const prisma = require('../config/database');

  await prisma.mtAccount.update({
    where: { id: req.mtAccount.id },
    data: {
      balance,
      equity,
      lastSyncAt: new Date(),
    },
  });

  res.json({
    success: true,
    message: 'Account stats updated',
  });
});

/**
 * Heartbeat from EA (keep-alive)
 * POST /api/signals/heartbeat
 * Auth: X-API-Token (MT Account)
 */
const heartbeat = asyncHandler(async (req, res) => {
  const prisma = require('../config/database');

  await prisma.mtAccount.update({
    where: { id: req.mtAccount.id },
    data: { lastSyncAt: new Date() },
  });

  res.json({
    success: true,
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  validateLicense,
  receiveSignal,
  signalValidation,
  getPendingSignals,
  reportExecution,
  reportClose,
  updateAccountStats,
  heartbeat,
};
