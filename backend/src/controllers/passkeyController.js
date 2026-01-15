/**
 * Passkey Controller
 * WebAuthn passwordless authentication
 */

const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const { isoBase64URL } = require('@simplewebauthn/server/helpers');
const prisma = require('../config/database');
const { asyncHandler, ApiError } = require('../middleware/errorHandler');
const authService = require('../services/authService');

// ============================================================================
// Configuration
// ============================================================================

const rpName = process.env.RP_NAME || 'CopyTrade Platform';
const rpID = process.env.RP_ID || 'localhost';
const origin = process.env.FRONTEND_URL || 'http://localhost:8000';

// Challenge expiration (5 minutes)
const CHALLENGE_EXPIRY_MS = 5 * 60 * 1000;

// ============================================================================
// Registration Flow
// ============================================================================

/**
 * Step 1: Generate registration options
 * POST /api/passkeys/register/options
 */
const getRegistrationOptions = asyncHandler(async (req, res) => {
  const { email } = req.body;
  
  if (!email) {
    throw new ApiError(400, 'Email is required', 'EMAIL_REQUIRED');
  }
  
  // Check if user exists
  let user = await prisma.user.findUnique({
    where: { email },
    include: { passkeys: true }
  });
  
  // Get existing credentials to exclude
  const excludeCredentials = user?.passkeys.map(passkey => ({
    id: isoBase64URL.toBuffer(passkey.credentialId),
    type: 'public-key',
    transports: passkey.transports || [],
  })) || [];
  
  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userID: user?.id || email, // Use email as temp ID for new users
    userName: email,
    userDisplayName: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : email,
    attestationType: 'none', // We don't need attestation for most use cases
    excludeCredentials,
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
      authenticatorAttachment: 'platform', // Prefer platform authenticators (Touch ID, Face ID)
    },
    supportedAlgorithmIDs: [-7, -257], // ES256, RS256
  });
  
  // Store challenge
  await prisma.webAuthnChallenge.create({
    data: {
      challenge: options.challenge,
      userId: user?.id || null,
      email: email,
      type: 'registration',
      expiresAt: new Date(Date.now() + CHALLENGE_EXPIRY_MS),
    }
  });
  
  // Clean up expired challenges
  await prisma.webAuthnChallenge.deleteMany({
    where: { expiresAt: { lt: new Date() } }
  });
  
  res.json({
    success: true,
    data: options
  });
});

/**
 * Step 2: Verify registration response
 * POST /api/passkeys/register/verify
 */
const verifyRegistration = asyncHandler(async (req, res) => {
  const { email, credential, deviceName } = req.body;
  
  if (!email || !credential) {
    throw new ApiError(400, 'Email and credential are required', 'MISSING_PARAMS');
  }
  
  // Find the challenge
  const storedChallenge = await prisma.webAuthnChallenge.findFirst({
    where: {
      email,
      type: 'registration',
      expiresAt: { gt: new Date() }
    },
    orderBy: { createdAt: 'desc' }
  });
  
  if (!storedChallenge) {
    throw new ApiError(400, 'Challenge expired or not found. Please try again.', 'CHALLENGE_EXPIRED');
  }
  
  let verification;
  try {
    verification = await verifyRegistrationResponse({
      response: credential,
      expectedChallenge: storedChallenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: false,
    });
  } catch (error) {
    console.error('[Passkey] Registration verification failed:', error);
    throw new ApiError(400, 'Passkey verification failed: ' + error.message, 'VERIFICATION_FAILED');
  }
  
  if (!verification.verified || !verification.registrationInfo) {
    throw new ApiError(400, 'Passkey verification failed', 'VERIFICATION_FAILED');
  }
  
  const { credentialPublicKey, credentialID, counter, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
  
  // Find or create user
  let user = await prisma.user.findUnique({ where: { email } });
  
  if (!user) {
    // Create new user (passkey-only registration)
    user = await prisma.user.create({
      data: {
        email,
        emailVerified: true, // Passkey registration implies email ownership
        status: 'ACTIVE',
      }
    });
  }
  
  // Store the passkey
  const passkey = await prisma.passkey.create({
    data: {
      userId: user.id,
      credentialId: isoBase64URL.fromBuffer(credentialID),
      credentialPublicKey: Buffer.from(credentialPublicKey),
      counter: BigInt(counter),
      credentialDeviceType: credentialDeviceType || 'singleDevice',
      credentialBackedUp: credentialBackedUp || false,
      transports: credential.response.transports || [],
      deviceName: deviceName || detectDeviceName(req.headers['user-agent']),
    }
  });
  
  // Delete used challenge
  await prisma.webAuthnChallenge.delete({ where: { id: storedChallenge.id } });
  
  // Generate tokens and log in
  const tokens = await authService.generateTokens(user);
  
  res.json({
    success: true,
    message: 'Passkey registered successfully',
    data: {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      passkey: {
        id: passkey.id,
        deviceName: passkey.deviceName,
        createdAt: passkey.createdAt,
      },
      ...tokens
    }
  });
});

// ============================================================================
// Authentication Flow
// ============================================================================

/**
 * Step 1: Generate authentication options
 * POST /api/passkeys/authenticate/options
 */
const getAuthenticationOptions = asyncHandler(async (req, res) => {
  const { email } = req.body;
  
  let allowCredentials = [];
  let userId = null;
  
  // If email provided, only allow that user's passkeys
  if (email) {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { passkeys: true }
    });
    
    if (!user) {
      throw new ApiError(404, 'No account found with this email', 'USER_NOT_FOUND');
    }
    
    if (user.passkeys.length === 0) {
      throw new ApiError(400, 'No passkeys registered for this account', 'NO_PASSKEYS');
    }
    
    userId = user.id;
    allowCredentials = user.passkeys.map(passkey => ({
      id: isoBase64URL.toBuffer(passkey.credentialId),
      type: 'public-key',
      transports: passkey.transports || [],
    }));
  }
  
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: 'preferred',
    allowCredentials: allowCredentials.length > 0 ? allowCredentials : undefined,
  });
  
  // Store challenge
  await prisma.webAuthnChallenge.create({
    data: {
      challenge: options.challenge,
      userId,
      email,
      type: 'authentication',
      expiresAt: new Date(Date.now() + CHALLENGE_EXPIRY_MS),
    }
  });
  
  res.json({
    success: true,
    data: options
  });
});

/**
 * Step 2: Verify authentication response
 * POST /api/passkeys/authenticate/verify
 */
const verifyAuthentication = asyncHandler(async (req, res) => {
  const { credential } = req.body;
  
  if (!credential) {
    throw new ApiError(400, 'Credential is required', 'MISSING_CREDENTIAL');
  }
  
  // Find the passkey by credential ID
  const credentialId = credential.id;
  const passkey = await prisma.passkey.findUnique({
    where: { credentialId },
    include: { user: true }
  });
  
  if (!passkey) {
    throw new ApiError(400, 'Passkey not found', 'PASSKEY_NOT_FOUND');
  }
  
  // Find the challenge
  const storedChallenge = await prisma.webAuthnChallenge.findFirst({
    where: {
      type: 'authentication',
      expiresAt: { gt: new Date() },
      OR: [
        { userId: passkey.userId },
        { userId: null } // Allow challenges without specific user
      ]
    },
    orderBy: { createdAt: 'desc' }
  });
  
  if (!storedChallenge) {
    throw new ApiError(400, 'Challenge expired or not found. Please try again.', 'CHALLENGE_EXPIRED');
  }
  
  let verification;
  try {
    verification = await verifyAuthenticationResponse({
      response: credential,
      expectedChallenge: storedChallenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      authenticator: {
        credentialID: isoBase64URL.toBuffer(passkey.credentialId),
        credentialPublicKey: passkey.credentialPublicKey,
        counter: Number(passkey.counter),
        transports: passkey.transports || [],
      },
      requireUserVerification: false,
    });
  } catch (error) {
    console.error('[Passkey] Authentication verification failed:', error);
    throw new ApiError(400, 'Authentication failed: ' + error.message, 'VERIFICATION_FAILED');
  }
  
  if (!verification.verified) {
    throw new ApiError(400, 'Authentication failed', 'VERIFICATION_FAILED');
  }
  
  // Update counter and last used
  await prisma.passkey.update({
    where: { id: passkey.id },
    data: {
      counter: BigInt(verification.authenticationInfo.newCounter),
      lastUsedAt: new Date(),
    }
  });
  
  // Update user last login
  await prisma.user.update({
    where: { id: passkey.userId },
    data: { lastLoginAt: new Date() }
  });
  
  // Delete used challenge
  await prisma.webAuthnChallenge.delete({ where: { id: storedChallenge.id } });
  
  // Generate tokens
  const tokens = await authService.generateTokens(passkey.user);
  
  res.json({
    success: true,
    message: 'Authentication successful',
    data: {
      user: {
        id: passkey.user.id,
        email: passkey.user.email,
        firstName: passkey.user.firstName,
        lastName: passkey.user.lastName,
      },
      ...tokens
    }
  });
});

// ============================================================================
// Passkey Management
// ============================================================================

/**
 * List user's passkeys
 * GET /api/passkeys
 */
const listPasskeys = asyncHandler(async (req, res) => {
  const passkeys = await prisma.passkey.findMany({
    where: { userId: req.user.id },
    select: {
      id: true,
      deviceName: true,
      credentialDeviceType: true,
      credentialBackedUp: true,
      lastUsedAt: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' }
  });
  
  res.json({
    success: true,
    data: passkeys
  });
});

/**
 * Rename a passkey
 * PATCH /api/passkeys/:id
 */
const updatePasskey = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { deviceName } = req.body;
  
  const passkey = await prisma.passkey.findFirst({
    where: { id, userId: req.user.id }
  });
  
  if (!passkey) {
    throw new ApiError(404, 'Passkey not found', 'PASSKEY_NOT_FOUND');
  }
  
  const updated = await prisma.passkey.update({
    where: { id },
    data: { deviceName },
    select: {
      id: true,
      deviceName: true,
      lastUsedAt: true,
      createdAt: true,
    }
  });
  
  res.json({
    success: true,
    data: updated
  });
});

/**
 * Delete a passkey
 * DELETE /api/passkeys/:id
 */
const deletePasskey = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  // Check passkey belongs to user
  const passkey = await prisma.passkey.findFirst({
    where: { id, userId: req.user.id }
  });
  
  if (!passkey) {
    throw new ApiError(404, 'Passkey not found', 'PASSKEY_NOT_FOUND');
  }
  
  // Check if this is the user's only auth method
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: {
      passkeys: true,
      oauthAccounts: true,
    }
  });
  
  const hasPassword = !!user.passwordHash;
  const hasOAuth = user.oauthAccounts.length > 0;
  const hasOtherPasskeys = user.passkeys.length > 1;
  
  if (!hasPassword && !hasOAuth && !hasOtherPasskeys) {
    throw new ApiError(400, 
      'Cannot delete your only authentication method. Add a password or another passkey first.',
      'LAST_AUTH_METHOD'
    );
  }
  
  await prisma.passkey.delete({ where: { id } });
  
  res.json({
    success: true,
    message: 'Passkey deleted successfully'
  });
});

// ============================================================================
// Helpers
// ============================================================================

/**
 * Detect device name from user agent
 */
function detectDeviceName(userAgent) {
  if (!userAgent) return 'Unknown Device';
  
  // iOS devices
  if (/iPhone/.test(userAgent)) return 'iPhone';
  if (/iPad/.test(userAgent)) return 'iPad';
  
  // macOS
  if (/Macintosh/.test(userAgent)) {
    if (/Chrome/.test(userAgent)) return 'Mac (Chrome)';
    if (/Safari/.test(userAgent)) return 'Mac (Safari)';
    return 'Mac';
  }
  
  // Windows
  if (/Windows/.test(userAgent)) {
    if (/Chrome/.test(userAgent)) return 'Windows (Chrome)';
    if (/Firefox/.test(userAgent)) return 'Windows (Firefox)';
    if (/Edge/.test(userAgent)) return 'Windows (Edge)';
    return 'Windows PC';
  }
  
  // Android
  if (/Android/.test(userAgent)) return 'Android Device';
  
  // Linux
  if (/Linux/.test(userAgent)) return 'Linux Device';
  
  return 'Unknown Device';
}

module.exports = {
  getRegistrationOptions,
  verifyRegistration,
  getAuthenticationOptions,
  verifyAuthentication,
  listPasskeys,
  updatePasskey,
  deletePasskey,
};
