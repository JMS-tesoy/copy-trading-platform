/**
 * Authentication Controller
 * Handles auth-related HTTP requests
 */

const { validationResult, body } = require('express-validator');
const authService = require('../services/authService');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');

/**
 * Validation rules
 */
const registerValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
  body('firstName').optional().trim().isLength({ min: 1, max: 50 }),
  body('lastName').optional().trim().isLength({ min: 1, max: 50 }),
];

const loginValidation = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

/**
 * Register new user
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, 'Validation failed', 'VALIDATION_ERROR');
  }

  const { email, password, firstName, lastName } = req.body;

  try {
    const result = await authService.register({
      email,
      password,
      firstName,
      lastName,
    });

    res.status(201).json({
      success: true,
      data: result,
      message: 'Registration successful. Please verify your email.',
    });
  } catch (error) {
    if (error.message === 'Email already registered') {
      throw new ApiError(409, error.message, 'EMAIL_EXISTS');
    }
    throw error;
  }
});

/**
 * Login with email/password
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ApiError(400, 'Validation failed', 'VALIDATION_ERROR');
  }

  const { email, password } = req.body;

  try {
    const result = await authService.login({ email, password });

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    throw new ApiError(401, error.message, 'AUTH_FAILED');
  }
});

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    throw new ApiError(400, 'Refresh token required', 'TOKEN_REQUIRED');
  }

  try {
    const tokens = await authService.refreshAccessToken(refreshToken);

    res.json({
      success: true,
      data: tokens,
    });
  } catch (error) {
    throw new ApiError(401, error.message, 'REFRESH_FAILED');
  }
});

/**
 * Logout
 * POST /api/auth/logout
 */
const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await authService.logout(refreshToken);
  }

  res.json({
    success: true,
    message: 'Logged out successfully',
  });
});

/**
 * Get current user
 * GET /api/auth/me
 */
const me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

/**
 * Verify email
 * GET /api/auth/verify-email/:token
 */
const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.params;

  try {
    await authService.verifyEmail(token);

    res.json({
      success: true,
      message: 'Email verified successfully',
    });
  } catch (error) {
    throw new ApiError(400, error.message, 'VERIFICATION_FAILED');
  }
});

/**
 * Request password reset
 * POST /api/auth/forgot-password
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    throw new ApiError(400, 'Email required', 'EMAIL_REQUIRED');
  }

  await authService.requestPasswordReset(email);

  res.json({
    success: true,
    message: 'If the email exists, a reset link has been sent.',
  });
});

/**
 * Reset password
 * POST /api/auth/reset-password
 */
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    throw new ApiError(400, 'Token and password required', 'MISSING_FIELDS');
  }

  try {
    await authService.resetPassword(token, password);

    res.json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    throw new ApiError(400, error.message, 'RESET_FAILED');
  }
});

module.exports = {
  register,
  registerValidation,
  login,
  loginValidation,
  refresh,
  logout,
  me,
  verifyEmail,
  forgotPassword,
  resetPassword,
};
