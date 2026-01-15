/**
 * API Routes Index
 * Consolidates all route modules
 */

const express = require('express');
const router = express.Router();

// Import route modules
const authRoutes = require('./auth');
const passkeyRoutes = require('./passkeys');
const signalRoutes = require('./signals');
const accountRoutes = require('./accounts');
const subscriptionRoutes = require('./subscriptions');
const masterRoutes = require('./masters');

// Mount routes
router.use('/auth', authRoutes);
router.use('/passkeys', passkeyRoutes);
router.use('/signals', signalRoutes);
router.use('/accounts', accountRoutes);
router.use('/subscriptions', subscriptionRoutes);
router.use('/masters', masterRoutes);

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
