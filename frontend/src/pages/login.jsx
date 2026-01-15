/**
 * Login Page
 */

import React, { useState, useEffect } from 'react';
import { navigate, Link } from 'gatsby';
import { useDispatch } from 'react-redux';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import GoogleIcon from '@mui/icons-material/Google';
import GitHubIcon from '@mui/icons-material/GitHub';

import { useAuth } from '../hooks';
import { login, clearAuthError } from '../store/actions/sessionActions';
import { PasskeyLoginButton } from '../components/common/PasskeyButton';

const LoginPage = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, loading, error } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [passkeyError, setPasskeyError] = useState(null);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/app/dashboard');
    }
  }, [isAuthenticated]);

  // Clear error on unmount
  useEffect(() => {
    return () => {
      dispatch(clearAuthError());
    };
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await dispatch(login(email, password));
      navigate('/app/dashboard');
    } catch (err) {
      // Error handled by reducer
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = (provider) => {
    const apiUrl = process.env.GATSBY_API_URL || 'http://localhost:3001/api';
    window.location.href = `${apiUrl}/auth/${provider}`;
  };

  const handlePasskeySuccess = () => {
    navigate('/app/dashboard');
  };

  const handlePasskeyError = (err) => {
    setPasskeyError(err.message);
  };

  if (loading) {
    return (
      <Box
        display="flex"
        alignItems="center"
        justifyContent="center"
        minHeight="100vh"
        bgcolor="background.default"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      display="flex"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      bgcolor="background.default"
      p={2}
    >
      <Card sx={{ maxWidth: 420, width: '100%' }}>
        <CardContent sx={{ p: 4 }}>
          <Typography variant="h4" fontWeight="bold" textAlign="center" mb={1}>
            Welcome Back
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            textAlign="center"
            mb={4}
          >
            Sign in to your copy trading account
          </Typography>

          {(error || passkeyError) && (
            <Alert severity="error" sx={{ mb: 3 }} onClose={() => setPasskeyError(null)}>
              {error || passkeyError}
            </Alert>
          )}

          {/* Passkey Login Button - Most prominent */}
          <PasskeyLoginButton
            onSuccess={handlePasskeySuccess}
            onError={handlePasskeyError}
            sx={{ mb: 2 }}
          />

          <Divider sx={{ mb: 2 }}>
            <Typography variant="caption" color="text.secondary">
              OR USE EMAIL
            </Typography>
          </Divider>

          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              sx={{ mb: 2 }}
            />

            <TextField
              fullWidth
              label="Password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              sx={{ mb: 3 }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword(!showPassword)}
                      edge="end"
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={submitting}
              sx={{ mb: 2 }}
            >
              {submitting ? <CircularProgress size={24} /> : 'Sign In'}
            </Button>
          </form>

          <Box textAlign="center" mb={3}>
            <Link
              to="/forgot-password"
              style={{ color: '#7B68EE', textDecoration: 'none' }}
            >
              Forgot password?
            </Link>
          </Box>

          <Divider sx={{ mb: 3 }}>
            <Typography variant="caption" color="text.secondary">
              OR
            </Typography>
          </Divider>

          <Box display="flex" gap={2} mb={3}>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<GoogleIcon />}
              onClick={() => handleOAuth('google')}
            >
              Google
            </Button>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<GitHubIcon />}
              onClick={() => handleOAuth('github')}
            >
              GitHub
            </Button>
          </Box>

          <Typography variant="body2" textAlign="center" color="text.secondary">
            Don't have an account?{' '}
            <Link
              to="/register"
              style={{ color: '#7B68EE', textDecoration: 'none' }}
            >
              Sign up
            </Link>
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default LoginPage;

export const Head = () => <title>Login | Copy Trading Platform</title>;
