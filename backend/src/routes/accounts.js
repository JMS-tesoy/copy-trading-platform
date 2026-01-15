/**
 * MT Account Routes
 * Manage MT4/MT5 trading accounts
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const prisma = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

// All routes require authentication
router.use(authenticate);

/**
 * Get user's MT accounts
 * GET /api/accounts
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const accounts = await prisma.mtAccount.findMany({
      where: { userId: req.user.id },
      select: {
        id: true,
        accountNumber: true,
        broker: true,
        server: true,
        platform: true,
        isMaster: true,
        isActive: true,
        balance: true,
        equity: true,
        lastSyncAt: true,
        createdAt: true,
        apiToken: true, // Only shown to owner
      },
    });

    res.json({
      success: true,
      data: { accounts },
    });
  })
);

/**
 * Register new MT account
 * POST /api/accounts
 */
router.post(
  '/',
  [
    body('accountNumber').notEmpty().withMessage('Account number required'),
    body('broker').notEmpty().withMessage('Broker required'),
    body('server').notEmpty().withMessage('Server required'),
    body('platform').isIn(['MT4', 'MT5']).withMessage('Platform must be MT4 or MT5'),
    body('isMaster').optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'Validation failed', 'VALIDATION_ERROR');
    }

    const { accountNumber, broker, server, platform, isMaster = false } = req.body;

    // Check if account already registered
    const existing = await prisma.mtAccount.findFirst({
      where: { accountNumber, broker },
    });

    if (existing) {
      throw new ApiError(409, 'Account already registered', 'ACCOUNT_EXISTS');
    }

    // If registering as master, check if user already has a master account
    if (isMaster) {
      const existingMaster = await prisma.mtAccount.findFirst({
        where: { userId: req.user.id, isMaster: true },
      });

      if (existingMaster) {
        throw new ApiError(409, 'You already have a master account', 'MASTER_EXISTS');
      }
    }

    const account = await prisma.mtAccount.create({
      data: {
        userId: req.user.id,
        accountNumber,
        broker,
        server,
        platform,
        isMaster,
      },
    });

    // Update user role if becoming master
    if (isMaster) {
      await prisma.user.update({
        where: { id: req.user.id },
        data: { role: 'MASTER' },
      });
    }

    res.status(201).json({
      success: true,
      data: {
        account: {
          id: account.id,
          accountNumber: account.accountNumber,
          broker: account.broker,
          server: account.server,
          platform: account.platform,
          isMaster: account.isMaster,
          apiToken: account.apiToken, // Return token for EA configuration
        },
      },
      message: 'Account registered successfully. Use the API token in your EA.',
    });
  })
);

/**
 * Get single account details
 * GET /api/accounts/:id
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const account = await prisma.mtAccount.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
      include: {
        masterProfile: true,
        _count: {
          select: {
            signals: true,
            copiedTrades: true,
          },
        },
      },
    });

    if (!account) {
      throw new ApiError(404, 'Account not found', 'NOT_FOUND');
    }

    res.json({
      success: true,
      data: { account },
    });
  })
);

/**
 * Regenerate API token
 * POST /api/accounts/:id/regenerate-token
 */
router.post(
  '/:id/regenerate-token',
  asyncHandler(async (req, res) => {
    const account = await prisma.mtAccount.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!account) {
      throw new ApiError(404, 'Account not found', 'NOT_FOUND');
    }

    const { v4: uuidv4 } = require('uuid');
    const newToken = uuidv4();

    await prisma.mtAccount.update({
      where: { id: req.params.id },
      data: { apiToken: newToken },
    });

    res.json({
      success: true,
      data: { apiToken: newToken },
      message: 'API token regenerated. Update your EA configuration.',
    });
  })
);

/**
 * Deactivate account
 * POST /api/accounts/:id/deactivate
 */
router.post(
  '/:id/deactivate',
  asyncHandler(async (req, res) => {
    const account = await prisma.mtAccount.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!account) {
      throw new ApiError(404, 'Account not found', 'NOT_FOUND');
    }

    await prisma.mtAccount.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });

    // If master, also deactivate subscriptions
    if (account.isMaster) {
      await prisma.subscription.updateMany({
        where: {
          masterProfile: {
            mtAccountId: req.params.id,
          },
        },
        data: { status: 'PAUSED' },
      });
    }

    res.json({
      success: true,
      message: 'Account deactivated',
    });
  })
);

/**
 * Delete account
 * DELETE /api/accounts/:id
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const account = await prisma.mtAccount.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!account) {
      throw new ApiError(404, 'Account not found', 'NOT_FOUND');
    }

    await prisma.mtAccount.delete({
      where: { id: req.params.id },
    });

    res.json({
      success: true,
      message: 'Account deleted',
    });
  })
);

module.exports = router;
