/**
 * Signal Routes
 * API endpoints for Master/Follower EA communication
 */

const express = require('express');
const router = express.Router();

const signalController = require('../controllers/signalController');
const { authenticateEA } = require('../middleware/auth');

// All signal routes require EA authentication via X-API-Token
router.use(authenticateEA);

// License validation (first thing EA calls)
router.post('/validate-license', signalController.validateLicense);

// Connection management
router.post('/connect', signalController.heartbeat);  // Same as heartbeat for now
router.post('/disconnect', signalController.heartbeat);

// Master EA endpoints
router.post('/', signalController.signalValidation, signalController.receiveSignal);
router.post('/receive', signalController.signalValidation, signalController.receiveSignal);

// Follower EA endpoints
router.get('/pending', signalController.getPendingSignals);
router.get('/poll', signalController.getPendingSignals);  // Alias for poll
router.post('/:copiedTradeId/executed', signalController.reportExecution);
router.post('/:copiedTradeId/closed', signalController.reportClose);

// Common endpoints
router.post('/account-update', signalController.updateAccountStats);
router.post('/heartbeat', signalController.heartbeat);

module.exports = router;
