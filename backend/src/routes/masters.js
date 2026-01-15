/**
 * Master Routes
 * Public master discovery and profile management
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');

const prisma = require('../config/database');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

/**
 * Get public masters list (discovery)
 * GET /api/masters
 */
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { sortBy = 'profit', limit = 20, offset = 0 } = req.query;

    const orderBy = {
      profit: { totalProfitPercent: 'desc' },
      winRate: { winRate: 'desc' },
      followers: { subscriptions: { _count: 'desc' } },
      newest: { createdAt: 'desc' },
    }[sortBy] || { totalProfitPercent: 'desc' };

    const masters = await prisma.masterProfile.findMany({
      where: { isPublic: true },
      include: {
        user: {
          select: { firstName: true, lastName: true, avatarUrl: true },
        },
        _count: {
          select: {
            subscriptions: { where: { status: 'ACTIVE' } },
          },
        },
      },
      orderBy,
      take: parseInt(limit),
      skip: parseInt(offset),
    });

    const total = await prisma.masterProfile.count({
      where: { isPublic: true },
    });

    res.json({
      success: true,
      data: {
        masters: masters.map((m) => ({
          id: m.id,
          displayName: m.displayName,
          description: m.description,
          avatarUrl: m.avatarUrl || m.user.avatarUrl,
          profitSharePercent: m.profitSharePercent,
          monthlyFee: m.monthlyFee,
          minBalance: m.minBalance,
          totalProfitPercent: m.totalProfitPercent,
          winRate: m.winRate,
          totalTrades: m.totalTrades,
          maxDrawdown: m.maxDrawdown,
          followerCount: m._count.subscriptions,
          maxFollowers: m.maxFollowers,
        })),
        pagination: {
          total,
          limit: parseInt(limit),
          offset: parseInt(offset),
        },
      },
    });
  })
);

/**
 * Get master profile details
 * GET /api/masters/:id
 */
router.get(
  '/:id',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const master = await prisma.masterProfile.findUnique({
      where: { id: req.params.id },
      include: {
        user: {
          select: { firstName: true, lastName: true, avatarUrl: true },
        },
        mtAccount: {
          select: { platform: true, broker: true },
        },
        _count: {
          select: {
            subscriptions: { where: { status: 'ACTIVE' } },
          },
        },
      },
    });

    if (!master) {
      throw new ApiError(404, 'Master not found', 'NOT_FOUND');
    }

    if (!master.isPublic && (!req.user || req.user.id !== master.userId)) {
      throw new ApiError(403, 'Master profile is private', 'PRIVATE');
    }

    // Get recent signals (last 30 days)
    const recentSignals = await prisma.signal.findMany({
      where: {
        masterAccountId: master.mtAccountId,
        createdAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        symbol: true,
        action: true,
        lotSize: true,
        entryPrice: true,
        closePrice: true,
        openedAt: true,
        closedAt: true,
      },
    });

    res.json({
      success: true,
      data: {
        master: {
          id: master.id,
          displayName: master.displayName,
          description: master.description,
          avatarUrl: master.avatarUrl || master.user.avatarUrl,
          platform: master.mtAccount.platform,
          broker: master.mtAccount.broker,
          profitSharePercent: master.profitSharePercent,
          monthlyFee: master.monthlyFee,
          minBalance: master.minBalance,
          totalProfitPercent: master.totalProfitPercent,
          winRate: master.winRate,
          totalTrades: master.totalTrades,
          maxDrawdown: master.maxDrawdown,
          followerCount: master._count.subscriptions,
          maxFollowers: master.maxFollowers,
          createdAt: master.createdAt,
        },
        recentSignals,
      },
    });
  })
);

/**
 * Create master profile (become a signal provider)
 * POST /api/masters
 */
router.post(
  '/',
  authenticate,
  [
    body('mtAccountId').notEmpty().withMessage('MT account ID required'),
    body('displayName').notEmpty().trim().isLength({ min: 3, max: 50 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('profitSharePercent').optional().isFloat({ min: 0, max: 50 }),
    body('monthlyFee').optional().isFloat({ min: 0 }),
    body('minBalance').optional().isFloat({ min: 0 }),
    body('maxFollowers').optional().isInt({ min: 1, max: 1000 }),
  ],
  asyncHandler(async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      throw new ApiError(400, 'Validation failed', 'VALIDATION_ERROR');
    }

    const {
      mtAccountId,
      displayName,
      description,
      profitSharePercent = 0,
      monthlyFee = 0,
      minBalance = 100,
      maxFollowers = 100,
    } = req.body;

    // Verify MT account belongs to user and is marked as master
    const mtAccount = await prisma.mtAccount.findFirst({
      where: {
        id: mtAccountId,
        userId: req.user.id,
        isMaster: true,
      },
    });

    if (!mtAccount) {
      throw new ApiError(404, 'Master MT account not found', 'ACCOUNT_NOT_FOUND');
    }

    // Check if profile already exists
    const existingProfile = await prisma.masterProfile.findUnique({
      where: { mtAccountId },
    });

    if (existingProfile) {
      throw new ApiError(409, 'Master profile already exists', 'PROFILE_EXISTS');
    }

    const masterProfile = await prisma.masterProfile.create({
      data: {
        userId: req.user.id,
        mtAccountId,
        displayName,
        description,
        profitSharePercent,
        monthlyFee,
        minBalance,
        maxFollowers,
      },
    });

    res.status(201).json({
      success: true,
      data: { masterProfile },
      message: 'Master profile created successfully',
    });
  })
);

/**
 * Update master profile
 * PATCH /api/masters/:id
 */
router.patch(
  '/:id',
  authenticate,
  [
    body('displayName').optional().trim().isLength({ min: 3, max: 50 }),
    body('description').optional().trim().isLength({ max: 1000 }),
    body('profitSharePercent').optional().isFloat({ min: 0, max: 50 }),
    body('monthlyFee').optional().isFloat({ min: 0 }),
    body('minBalance').optional().isFloat({ min: 0 }),
    body('maxFollowers').optional().isInt({ min: 1, max: 1000 }),
    body('isPublic').optional().isBoolean(),
  ],
  asyncHandler(async (req, res) => {
    const masterProfile = await prisma.masterProfile.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!masterProfile) {
      throw new ApiError(404, 'Master profile not found', 'NOT_FOUND');
    }

    const updated = await prisma.masterProfile.update({
      where: { id: req.params.id },
      data: req.body,
    });

    res.json({
      success: true,
      data: { masterProfile: updated },
    });
  })
);

/**
 * Get master's followers
 * GET /api/masters/:id/followers
 */
router.get(
  '/:id/followers',
  authenticate,
  asyncHandler(async (req, res) => {
    const masterProfile = await prisma.masterProfile.findFirst({
      where: {
        id: req.params.id,
        userId: req.user.id,
      },
    });

    if (!masterProfile) {
      throw new ApiError(404, 'Master profile not found', 'NOT_FOUND');
    }

    const followers = await prisma.subscription.findMany({
      where: {
        masterProfileId: req.params.id,
        status: { in: ['ACTIVE', 'PAUSED'] },
      },
      include: {
        follower: {
          select: { firstName: true, lastName: true, avatarUrl: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({
      success: true,
      data: {
        followers: followers.map((f) => ({
          id: f.id,
          follower: f.follower,
          status: f.status,
          totalProfit: f.totalProfit,
          totalTrades: f.totalTrades,
          createdAt: f.createdAt,
        })),
      },
    });
  })
);

/**
 * Get master's performance stats
 * GET /api/masters/:id/stats
 */
router.get(
  '/:id/stats',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const master = await prisma.masterProfile.findUnique({
      where: { id: req.params.id },
    });

    if (!master || (!master.isPublic && (!req.user || req.user.id !== master.userId))) {
      throw new ApiError(404, 'Master not found', 'NOT_FOUND');
    }

    // Get signals for statistics
    const signals = await prisma.signal.findMany({
      where: { masterAccountId: master.mtAccountId },
      select: {
        action: true,
        symbol: true,
        entryPrice: true,
        closePrice: true,
        lotSize: true,
        openedAt: true,
        closedAt: true,
      },
    });

    // Calculate symbol distribution
    const symbolStats = {};
    for (const signal of signals) {
      if (!symbolStats[signal.symbol]) {
        symbolStats[signal.symbol] = { count: 0, wins: 0 };
      }
      symbolStats[signal.symbol].count++;
    }

    // Monthly performance (simplified)
    const monthlyPerformance = await prisma.$queryRaw`
      SELECT 
        DATE_TRUNC('month', "openedAt") as month,
        COUNT(*) as trades
      FROM signals
      WHERE "masterAccountId" = ${master.mtAccountId}
      GROUP BY DATE_TRUNC('month', "openedAt")
      ORDER BY month DESC
      LIMIT 12
    `;

    res.json({
      success: true,
      data: {
        stats: {
          totalProfitPercent: master.totalProfitPercent,
          winRate: master.winRate,
          totalTrades: master.totalTrades,
          maxDrawdown: master.maxDrawdown,
        },
        symbolDistribution: symbolStats,
        monthlyPerformance,
      },
    });
  })
);

module.exports = router;
