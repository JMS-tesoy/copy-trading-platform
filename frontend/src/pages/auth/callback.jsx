/**
 * OAuth Callback Page
 * Handles OAuth redirect and token extraction
 */

import React, { useEffect } from 'react';
import { navigate } from 'gatsby';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

import { handleOAuthCallback } from '../../store/actions/sessionActions';

const AuthCallbackPage = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const processCallback = async () => {
      // Get tokens from URL params
      const params = new URLSearchParams(window.location.search);
      const accessToken = params.get('accessToken');
      const refreshToken = params.get('refreshToken');
      const error = params.get('error');

      if (error) {
        console.error('OAuth error:', error);
        navigate('/login?error=' + error);
        return;
      }

      if (!accessToken || !refreshToken) {
        console.error('Missing tokens');
        navigate('/login?error=missing_tokens');
        return;
      }

      try {
        await dispatch(handleOAuthCallback(accessToken, refreshToken));
        navigate('/app/dashboard');
      } catch (err) {
        console.error('Auth callback error:', err);
        navigate('/login?error=auth_failed');
      }
    };

    processCallback();
  }, [dispatch]);

  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      bgcolor="background.default"
    >
      <CircularProgress size={48} />
      <Typography variant="body1" color="text.secondary" mt={3}>
        Completing sign in...
      </Typography>
    </Box>
  );
};

export default AuthCallbackPage;

export const Head = () => <title>Signing in... | Copy Trading Platform</title>;
