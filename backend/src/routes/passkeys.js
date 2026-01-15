/**
 * Passkey Routes
 * WebAuthn passwordless authentication endpoints
 */

const express = require('express');
const router = express.Router();
const passkeyController = require('../controllers/passkeyController');
const { authenticate } = require('../middleware/auth');

// ============================================================================
// Public Routes (No Auth Required)
// ============================================================================

// Registration
router.post('/register/options', passkeyController.getRegistrationOptions);
router.post('/register/verify', passkeyController.verifyRegistration);

// Authentication
router.post('/authenticate/options', passkeyController.getAuthenticationOptions);
router.post('/authenticate/verify', passkeyController.verifyAuthentication);

// ============================================================================
// Protected Routes (Auth Required)
// ============================================================================

// Passkey management (requires login)
router.get('/', authenticate, passkeyController.listPasskeys);
router.patch('/:id', authenticate, passkeyController.updatePasskey);
router.delete('/:id', authenticate, passkeyController.deletePasskey);

// Add passkey to existing account
router.post('/add/options', authenticate, async (req, res, next) => {
  req.body.email = req.user.email;
  passkeyController.getRegistrationOptions(req, res, next);
});
router.post('/add/verify', authenticate, async (req, res, next) => {
  req.body.email = req.user.email;
  passkeyController.verifyRegistration(req, res, next);
});

module.exports = router;