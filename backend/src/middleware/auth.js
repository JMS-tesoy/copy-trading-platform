/**
 * Authentication Middleware
 * JWT verification and user extraction
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const prisma = require('../config/database');

/**
 * Verify JWT token and attach user to request
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = jwt.verify(token, config.jwt.secret);

      // Fetch user from database
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          firstName: true,
          lastName: true,
        },
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'User not found',
          code: 'USER_NOT_FOUND',
        });
      }

      if (user.status === 'SUSPENDED') {
        return res.status(403).json({
          success: false,
          error: 'Account suspended',
          code: 'ACCOUNT_SUSPENDED',
        });
      }

      req.user = user;
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expired',
          code: 'TOKEN_EXPIRED',
        });
      }
      throw jwtError;
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({
      success: false,
      error: 'Invalid token',
      code: 'INVALID_TOKEN',
    });
  }
};

/**
 * Verify MT Account API Token (for EA requests)
 */
const authenticateEA = async (req, res, next) => {
  try {
    const apiToken = req.headers['x-api-token'];

    if (!apiToken) {
      return res.status(401).json({
        success: false,
        error: 'API token required',
        code: 'API_TOKEN_REQUIRED',
      });
    }

    // Find MT account by API token
    const mtAccount = await prisma.mtAccount.findUnique({
      where: { apiToken },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
          },
        },
      },
    });

    if (!mtAccount) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API token',
        code: 'INVALID_API_TOKEN',
      });
    }

    if (!mtAccount.isActive) {
      return res.status(403).json({
        success: false,
        error: 'MT account deactivated',
        code: 'ACCOUNT_DEACTIVATED',
      });
    }

    if (mtAccount.user.status === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        error: 'User account suspended',
        code: 'USER_SUSPENDED',
      });
    }

    req.mtAccount = mtAccount;
    req.user = mtAccount.user;
    next();
  } catch (error) {
    console.error('EA auth middleware error:', error);
    return res.status(500).json({
      success: false,
      error: 'Authentication failed',
      code: 'AUTH_FAILED',
    });
  }
};

/**
 * Role-based authorization
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
        code: 'FORBIDDEN',
      });
    }

    next();
  };
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, config.jwt.secret);

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
        },
      });

      if (user && user.status !== 'SUSPENDED') {
        req.user = user;
      }
    }
  } catch (error) {
    // Silently fail - user will be undefined
  }

  next();
};

module.exports = {
  authenticate,
  authenticateEA,
  authorize,
  optionalAuth,
};
