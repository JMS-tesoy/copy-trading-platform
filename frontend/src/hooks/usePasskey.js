/**
 * usePasskey Hook
 * WebAuthn passkey authentication for React
 */

import { useState, useCallback } from 'react';
import { useDispatch } from 'react-redux';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import tradeApiClient from '../services/tradeApiClient';
import { setAuthenticated, setUserData } from '../store/actions/sessionActions';

/**
 * Check if WebAuthn is supported in this browser
 */
export const isPasskeySupported = () => {
  return (
    typeof window !== 'undefined' &&
    window.PublicKeyCredential !== undefined &&
    typeof window.PublicKeyCredential === 'function'
  );
};

/**
 * Check if platform authenticator is available (Touch ID, Face ID, Windows Hello)
 */
export const isPlatformAuthenticatorAvailable = async () => {
  if (!isPasskeySupported()) return false;
  
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
};

/**
 * usePasskey Hook
 * Provides passkey registration and authentication functionality
 */
const usePasskey = () => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Register a new passkey (for new users or adding to existing account)
   * @param {string} email - User's email
   * @param {string} deviceName - Optional friendly name for the device
   * @returns {Promise<Object>} - User data and tokens
   */
  const register = useCallback(async (email, deviceName = null) => {
    if (!isPasskeySupported()) {
      throw new Error('Passkeys are not supported in this browser');
    }

    setLoading(true);
    setError(null);

    try {
      // Step 1: Get registration options from server
      const optionsResponse = await tradeApiClient.post('/passkeys/register/options', {
        email,
      });

      if (!optionsResponse.success) {
        throw new Error(optionsResponse.error || 'Failed to get registration options');
      }

      const options = optionsResponse.data;

      // Step 2: Create credential using browser WebAuthn API
      const credential = await startRegistration(options);

      // Step 3: Send credential to server for verification
      const verifyResponse = await tradeApiClient.post('/passkeys/register/verify', {
        email,
        credential,
        deviceName,
      });

      if (!verifyResponse.success) {
        throw new Error(verifyResponse.error || 'Registration verification failed');
      }

      // Step 4: Store tokens and update state
      const { user, accessToken, refreshToken } = verifyResponse.data;
      
      tradeApiClient.setToken(accessToken);
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      dispatch(setAuthenticated(true));
      dispatch(setUserData(user));

      setLoading(false);
      return verifyResponse.data;

    } catch (err) {
      const errorMessage = err.name === 'NotAllowedError'
        ? 'Passkey registration was cancelled or not allowed'
        : err.message || 'Passkey registration failed';
      
      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  }, [dispatch]);

  /**
   * Authenticate with an existing passkey
   * @param {string} email - Optional: User's email (for user-specific passkeys)
   * @returns {Promise<Object>} - User data and tokens
   */
  const authenticate = useCallback(async (email = null) => {
    if (!isPasskeySupported()) {
      throw new Error('Passkeys are not supported in this browser');
    }

    setLoading(true);
    setError(null);

    try {
      // Step 1: Get authentication options from server
      const optionsResponse = await tradeApiClient.post('/passkeys/authenticate/options', {
        email,
      });

      if (!optionsResponse.success) {
        throw new Error(optionsResponse.error || 'Failed to get authentication options');
      }

      const options = optionsResponse.data;

      // Step 2: Get credential using browser WebAuthn API
      const credential = await startAuthentication(options);

      // Step 3: Send credential to server for verification
      const verifyResponse = await tradeApiClient.post('/passkeys/authenticate/verify', {
        credential,
      });

      if (!verifyResponse.success) {
        throw new Error(verifyResponse.error || 'Authentication verification failed');
      }

      // Step 4: Store tokens and update state
      const { user, accessToken, refreshToken } = verifyResponse.data;
      
      tradeApiClient.setToken(accessToken);
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);

      dispatch(setAuthenticated(true));
      dispatch(setUserData(user));

      setLoading(false);
      return verifyResponse.data;

    } catch (err) {
      const errorMessage = err.name === 'NotAllowedError'
        ? 'Passkey authentication was cancelled or not allowed'
        : err.message || 'Passkey authentication failed';
      
      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  }, [dispatch]);

  /**
   * Add a passkey to existing account (user must be logged in)
   * @param {string} deviceName - Optional friendly name for the device
   * @returns {Promise<Object>} - New passkey info
   */
  const addPasskey = useCallback(async (deviceName = null) => {
    if (!isPasskeySupported()) {
      throw new Error('Passkeys are not supported in this browser');
    }

    setLoading(true);
    setError(null);

    try {
      // Step 1: Get registration options
      const optionsResponse = await tradeApiClient.post('/passkeys/add/options', {});

      if (!optionsResponse.success) {
        throw new Error(optionsResponse.error || 'Failed to get registration options');
      }

      // Step 2: Create credential
      const credential = await startRegistration(optionsResponse.data);

      // Step 3: Verify with server
      const verifyResponse = await tradeApiClient.post('/passkeys/add/verify', {
        credential,
        deviceName,
      });

      if (!verifyResponse.success) {
        throw new Error(verifyResponse.error || 'Failed to add passkey');
      }

      setLoading(false);
      return verifyResponse.data;

    } catch (err) {
      const errorMessage = err.name === 'NotAllowedError'
        ? 'Passkey creation was cancelled'
        : err.message || 'Failed to add passkey';
      
      setError(errorMessage);
      setLoading(false);
      throw new Error(errorMessage);
    }
  }, []);

  /**
   * List user's passkeys
   */
  const listPasskeys = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await tradeApiClient.get('/passkeys');
      setLoading(false);
      return response.data || [];
    } catch (err) {
      setError(err.message);
      setLoading(false);
      throw err;
    }
  }, []);

  /**
   * Delete a passkey
   * @param {string} id - Passkey ID
   */
  const deletePasskey = useCallback(async (id) => {
    setLoading(true);
    setError(null);

    try {
      const response = await tradeApiClient.delete(`/passkeys/${id}`);
      setLoading(false);
      return response;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      throw err;
    }
  }, []);

  /**
   * Rename a passkey
   * @param {string} id - Passkey ID
   * @param {string} deviceName - New name
   */
  const renamePasskey = useCallback(async (id, deviceName) => {
    setLoading(true);
    setError(null);

    try {
      const response = await tradeApiClient.patch(`/passkeys/${id}`, { deviceName });
      setLoading(false);
      return response.data;
    } catch (err) {
      setError(err.message);
      setLoading(false);
      throw err;
    }
  }, []);

  return {
    // State
    loading,
    error,
    
    // Auth methods
    register,
    authenticate,
    
    // Management methods
    addPasskey,
    listPasskeys,
    deletePasskey,
    renamePasskey,
    
    // Utility
    isSupported: isPasskeySupported(),
  };
};

export default usePasskey;
