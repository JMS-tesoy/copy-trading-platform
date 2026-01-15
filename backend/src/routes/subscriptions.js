/**
 * Subscription Routes
 * Manage follower subscriptions to masters
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const prisma = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

router.use(authenticate);

/**
 * Get user's subscriptions
 * GET /api/subscriptions
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const subscriptions = await prisma.subscription.findMany({
      where: { followerId: req.user.id },
      include: {
        masterProfile: {
          include: {
            user: {
              select: { firstName: true, lastName: true, avatarUrl: true },
            },
          },
        },
        followerAccount: {
          select: { accountNumber: true, broker: true, platform: true },
        },
        _count: {
          select: { copiedTrades: true },
        },
      },
    });

    res.json({
      success: true,
      data: { subscriptions },
    });
  })
);

/**
 * Subscribe to a master
 * POST /api/subscriptions
 */
router.post(
  '/',
  [
    body('masterProfileId').notEmpty().withMessage('Master profile ID required'),
    body('followerAccountId').notEmpty().withMessage('Follower account ID required'),
    body('lotMultiplier').optional().isFloat({ min: 0.01, max: 10 }),
    body('maxLotSize').optional().isFloat({ min: 0.01, max: 100 }),
    body('riskPercent').optional().isFloat({ min: 0.1, max: 100 }),
    body('maxDailyLoss').optional().isFloat({ min: 0 }),
    body('maxOpenTrades').optional().isInt({ min: 1, max: 100 }),
    body('copyStopLoss').optional().isBoolean(),
    body('copyTakeProfit').optional().isBoolean(),
    body('allowedSymbols').optional().isArray(),
    body('blockedSymbols').optional().isArray(),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'Validation failed', 'VALIDATION_ERROR');
    }

    const {
      masterProfileId,
      followerAccountId,
      lotMultiplier = 1,
      maxLotSize = 1,
      riskPercent,
      maxDailyLoss,
      maxOpenTrades = 10,
      copyStopLoss = true,
      copyTakeProfit = true,
      allowedSymbols = [],
      blockedSymbols = [],
    } = req.body;

    // Verify master exists and is public
    const masterProfile = await prisma.masterProfile.findUnique({
      where: { id: masterProfileId },
    });

    if (!masterProfile) {
      throw new ApiError(404, 'Master not found', 'MASTER_NOT_FOUND');
    }

    if (!masterProfile.isPublic) {
      throw new ApiError(403, 'Master is not accepting followers', 'MASTER_PRIVATE');
    }

    // Verify follower account belongs to user
    const followerAccount = await prisma.mtAccount.findFirst({
      where: {
        id: followerAccountId,
        userId: req.user.id,
        isMaster: false,
      },
    });

    if (!followerAccount) {
      throw new ApiError(404, 'Follower account not found', 'ACCOUNT_NOT_FOUND');
    }

    // Check for existing subscription
    const existingSub = await prisma.subscription.findFirst({
      where: {
        followerId: req.user.id,
        masterProfileId,
        followerAccountId,
      },
    });

    if (existingSub) {
      throw new ApiError(409, 'Already subscribed to this master', 'ALREADY_SUBSCRIBED');
    }

    // Check follower count limit
    const followerCount = await prisma.subscription.count({
      where: {
        masterProfileId,
        status: 'ACTIVE',
      },
    });

    if (followerCount >= masterProfile.maxFollowers) {
      throw new ApiError(403, 'Master has reached maximum followers', 'MAX_FOLLOWERS');
    }

    // Check minimum balance requirement
    if (Number(followerAccount.balance) < Number(masterProfile.minBalance)) {
      throw new ApiError(
        403,
        `Minimum balance of ${masterProfile.minBalance} required`,
        'INSUFFICIENT_BALANCE'
      );
    }

    // Create subscription
    const subscription = await prisma.subscription.create({
      data: {
        followerId: req.user.id,
        masterProfileId,
        followerAccountId,
        lotMultiplier,
        maxLotSize,
        riskPercent,
        maxDailyLoss,
        maxOpenTrades,
        copyStopLoss,
        copyTakeProfit,
        allowedSymbols,
        blockedSymbols,
        status: 'ACTIVE',
      },
      include: {
        masterProfile: {
          include: {
            user: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    res.status(201).json({
      success: true,
      data: { subscription },
      message: 'Successfully subscribed to master',
    });
  })
);

/**
 * Get subscription details
 * GET /api/subscriptions/:id
 */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: req.params.id,
        followerId: req.user.id,
      },
      include: {
        masterProfile: {
          include: {
            user: { select: { firstName: true, lastName: true, avatarUrl: true } },
          },
        },
        followerAccount: true,
        copiedTrades: {
          take: 50,
          orderBy: { createdAt: 'desc' },
          include: {
            signal: true,
          },
        },
      },
    });

    if (!subscription) {
      throw new ApiError(404, 'Subscription not found', 'NOT_FOUND');
    }

    res.json({
      success: true,
      data: { subscription },
    });
  })
);

/**
 * Update subscription settings
 * PATCH /api/subscriptions/:id
 */
router.patch(
  '/:id',
  [
    body('lotMultiplier').optional().isFloat({ min: 0.01, max: 10 }),
    body('maxLotSize').optional().isFloat({ min: 0.01, max: 100 }),
    body('riskPercent').optional().isFloat({ min: 0.1, max: 100 }),
    body('maxDailyLoss').optional().isFloat({ min: 0 }),
    body('maxOpenTrades').optional().isInt({ min: 1, max: 100 }),
    body('copyStopLoss').optional().isBoolean(),
    body('copyTakeProfit').optional().isBoolean(),
    body('allowedSymbols').optional().isArray(),
    body('blockedSymbols').optional().isArray(),
  ],
  asyncHandler(async (req, res) => {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: req.params.id,
        followerId: req.user.id,
      },
    });

    if (!subscription) {
      throw new ApiError(404, 'Subscription not found', 'NOT_FOUND');
    }

    const updated = await prisma.subscription.update({
      where: { id: req.params.id },
      data: req.body,
    });

    res.json({
      success: true,
      data: { subscription: updated },
    });
  })
);

/**
 * Pause subscription
 * POST /api/subscriptions/:id/pause
 */
router.post(
  '/:id/pause',
  asyncHandler(async (req, res) => {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: req.params.id,
        followerId: req.user.id,
        status: 'ACTIVE',
      },
    });

    if (!subscription) {
      throw new ApiError(404, 'Active subscription not found', 'NOT_FOUND');
    }

    await prisma.subscription.update({
      where: { id: req.params.id },
      data: {
        status: 'PAUSED',
        pausedAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: 'Subscription paused',
    });
  })
);

/**
 * Resume subscription
 * POST /api/subscriptions/:id/resume
 */
router.post(
  '/:id/resume',
  asyncHandler(async (req, res) => {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: req.params.id,
        followerId: req.user.id,
        status: 'PAUSED',
      },
    });

    if (!subscription) {
      throw new ApiError(404, 'Paused subscription not found', 'NOT_FOUND');
    }

    await prisma.subscription.update({
      where: { id: req.params.id },
      data: {
        status: 'ACTIVE',
        pausedAt: null,
      },
    });

    res.json({
      success: true,
      message: 'Subscription resumed',
    });
  })
);

/**
 * Cancel subscription
 * DELETE /api/subscriptions/:id
 */
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const subscription = await prisma.subscription.findFirst({
      where: {
        id: req.params.id,
        followerId: req.user.id,
      },
    });

    if (!subscription) {
      throw new ApiError(404, 'Subscription not found', 'NOT_FOUND');
    }

    await prisma.subscription.update({
      where: { id: req.params.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: 'Subscription cancelled',
    });
  })
);

module.exports = router;
