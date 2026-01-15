/**
 * PasskeyButton Component
 * Renders a button for passkey authentication/registration
 */

import React, { useEffect, useState } from 'react';
import { Button, CircularProgress, Typography, Box } from '@mui/material';
import FingerprintIcon from '@mui/icons-material/Fingerprint';
import usePasskey, { isPasskeySupported, isPlatformAuthenticatorAvailable } from '../../hooks/usePasskey';

/**
 * @typedef {Object} PasskeyButtonProps
 * @property {'login' | 'register'} mode - Button mode
 * @property {string} [email] - User email (required for register, optional for login)
 * @property {Function} [onSuccess] - Called on successful auth
 * @property {Function} [onError] - Called on error
 * @property {string} [label] - Custom button label
 * @property {boolean} [fullWidth] - Full width button
 * @property {string} [variant] - MUI button variant
 * @property {string} [size] - MUI button size
 */

/**
 * PasskeyButton Component
 * @param {PasskeyButtonProps} props
 */
const PasskeyButton = ({
  mode = 'login',
  email = '',
  onSuccess,
  onError,
  label,
  fullWidth = true,
  variant = 'outlined',
  size = 'large',
  sx = {},
}) => {
  const { register, authenticate, loading, error } = usePasskey();
  const [isAvailable, setIsAvailable] = useState(false);
  const [checking, setChecking] = useState(true);

  // Check if passkeys are available
  useEffect(() => {
    const checkAvailability = async () => {
      if (!isPasskeySupported()) {
        setIsAvailable(false);
        setChecking(false);
        return;
      }

      const platformAvailable = await isPlatformAuthenticatorAvailable();
      setIsAvailable(platformAvailable);
      setChecking(false);
    };

    checkAvailability();
  }, []);

  const handleClick = async () => {
    try {
      let result;
      
      if (mode === 'register') {
        if (!email) {
          throw new Error('Email is required for passkey registration');
        }
        result = await register(email);
      } else {
        result = await authenticate(email || null);
      }

      if (onSuccess) {
        onSuccess(result);
      }
    } catch (err) {
      console.error('Passkey error:', err);
      if (onError) {
        onError(err);
      }
    }
  };

  // Don't show if still checking or not available
  if (checking) {
    return null;
  }

  if (!isAvailable) {
    return null;
  }

  const defaultLabel = mode === 'register' 
    ? 'Register with Passkey'
    : 'Sign in with Passkey';

  return (
    <Box sx={{ width: fullWidth ? '100%' : 'auto', ...sx }}>
      <Button
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        onClick={handleClick}
        disabled={loading || (mode === 'register' && !email)}
        startIcon={loading ? <CircularProgress size={20} /> : <FingerprintIcon />}
        sx={{
          borderColor: 'divider',
          color: 'text.primary',
          py: 1.5,
          '&:hover': {
            borderColor: 'primary.main',
            backgroundColor: 'action.hover',
          },
        }}
      >
        {loading ? 'Please wait...' : (label || defaultLabel)}
      </Button>
      
      {error && (
        <Typography 
          color="error" 
          variant="caption" 
          sx={{ mt: 1, display: 'block', textAlign: 'center' }}
        >
          {error}
        </Typography>
      )}
    </Box>
  );
};

/**
 * Passkey Login Button
 * Simplified component for login pages
 */
export const PasskeyLoginButton = ({ onSuccess, onError, ...props }) => (
  <PasskeyButton 
    mode="login" 
    onSuccess={onSuccess} 
    onError={onError}
    label="Sign in with Fingerprint"
    {...props}
  />
);

/**
 * Passkey Register Button
 * Simplified component for registration pages
 */
export const PasskeyRegisterButton = ({ email, onSuccess, onError, ...props }) => (
  <PasskeyButton 
    mode="register" 
    email={email}
    onSuccess={onSuccess} 
    onError={onError}
    label="Register with Fingerprint"
    {...props}
  />
);

export default PasskeyButton;
