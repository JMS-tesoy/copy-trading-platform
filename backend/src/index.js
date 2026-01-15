/**
 * Copy Trading Platform - Backend Server
 * Node.js + Express + PostgreSQL + WebSocket
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const passport = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const { Strategy: GitHubStrategy } = require('passport-github2');
const http = require('http');

// Configuration
const config = require('./config');

// Database
const prisma = require('./config/database');

// Middleware
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Routes
const routes = require('./routes');

// WebSocket
const wsService = require('./websocket');

// Signal Service (connect to WebSocket)
const signalService = require('./services/signalService');

// Initialize Express
const app = express();

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Security headers
app.use(helmet());

// CORS
app.use(cors({
  origin: config.corsOrigins,
  credentials: true,
}));

// Request logging
app.use(morgan(config.isDev ? 'dev' : 'combined'));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Initialize Passport
app.use(passport.initialize());

// ============================================================================
// PASSPORT STRATEGIES
// ============================================================================

// Google OAuth
if (config.oauth.google.clientId) {
  passport.use(new GoogleStrategy({
    clientID: config.oauth.google.clientId,
    clientSecret: config.oauth.google.clientSecret,
    callbackURL: config.oauth.google.callbackUrl,
  }, (accessToken, refreshToken, profile, done) => {
    done(null, profile);
  }));
}

// GitHub OAuth
if (config.oauth.github.clientId) {
  passport.use(new GitHubStrategy({
    clientID: config.oauth.github.clientId,
    clientSecret: config.oauth.github.clientSecret,
    callbackURL: config.oauth.github.callbackUrl,
    scope: ['user:email'],
  }, (accessToken, refreshToken, profile, done) => {
    done(null, profile);
  }));
}

// ============================================================================
// ROUTES
// ============================================================================

// API Routes
app.use('/api', routes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Copy Trading Platform API',
    version: '1.0.0',
    status: 'running',
    documentation: '/api/docs',
  });
});

// 404 handler
app.use(notFound);

// Error handler
app.use(errorHandler);

// ============================================================================
// SERVER START
// ============================================================================

const server = http.createServer(app);

// Initialize WebSocket
wsService.init(server);

// Connect signal service to WebSocket
signalService.setWebSocketService(wsService);

// Start server
const startServer = async () => {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✓ Database connected');

    // Start HTTP server
    server.listen(config.port, () => {
      console.log(`✓ Server running on port ${config.port}`);
      console.log(`✓ Environment: ${config.env}`);
      console.log(`✓ API URL: ${config.apiUrl}`);
      console.log(`✓ WebSocket ready on /ws`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async () => {
  console.log('\nShutting down...');
  
  wsService.shutdown();
  
  await prisma.$disconnect();
  
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Start
startServer();

module.exports = app;
