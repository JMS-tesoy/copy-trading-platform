/**
 * Authentication Routes
 */

const express = require('express');
const passport = require('passport');
const router = express.Router();

const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const config = require('../config');
const authService = require('../services/authService');

// Email/Password routes
router.post('/register', authController.registerValidation, authController.register);
router.post('/login', authController.loginValidation, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

// Protected routes
router.get('/me', authenticate, authController.me);

// Email verification
router.get('/verify-email/:token', authController.verifyEmail);

// Password reset
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

// ============================================================================
// OAuth Routes - Google
// ============================================================================

router.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false,
  })
);

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login' }),
  async (req, res) => {
    try {
      const result = await authService.handleOAuthLogin({
        provider: 'GOOGLE',
        providerId: req.user.id,
        email: req.user.emails[0].value,
        firstName: req.user.name?.givenName,
        lastName: req.user.name?.familyName,
        avatarUrl: req.user.photos?.[0]?.value,
      });

      // Redirect to frontend with tokens
      const redirectUrl = `${config.frontendUrl}/auth/callback?accessToken=${result.accessToken}&refreshToken=${result.refreshToken}`;
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('Google OAuth error:', error);
      res.redirect(`${config.frontendUrl}/login?error=oauth_failed`);
    }
  }
);

// ============================================================================
// OAuth Routes - GitHub
// ============================================================================

router.get(
  '/github',
  passport.authenticate('github', {
    scope: ['user:email'],
    session: false,
  })
);

router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: '/login' }),
  async (req, res) => {
    try {
      const email = req.user.emails?.[0]?.value || `${req.user.id}@github.local`;

      const result = await authService.handleOAuthLogin({
        provider: 'GITHUB',
        providerId: String(req.user.id),
        email,
        firstName: req.user.displayName?.split(' ')[0],
        lastName: req.user.displayName?.split(' ').slice(1).join(' '),
        avatarUrl: req.user.photos?.[0]?.value,
      });

      const redirectUrl = `${config.frontendUrl}/auth/callback?accessToken=${result.accessToken}&refreshToken=${result.refreshToken}`;
      res.redirect(redirectUrl);
    } catch (error) {
      console.error('GitHub OAuth error:', error);
      res.redirect(`${config.frontendUrl}/login?error=oauth_failed`);
    }
  }
);

module.exports = router;
