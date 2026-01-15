import React, { useState } from 'react';
import { Link } from 'gatsby';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);

    // Simulate API call for now
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      // TODO: Connect to Redux action: dispatch(forgotPassword(email));
    }, 1500);
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        py: 12,
        px: 4,
      }}
    >
      <Container maxWidth="xs">
        <Card sx={{ borderRadius: 2, boxShadow: 3 }}>
          <CardContent sx={{ p: 4 }}>
            <Box textAlign="center" mb={3}>
              <Typography variant="h5" fontWeight="bold" gutterBottom>
                Reset Password
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Enter your email address and we'll send you a link to reset your password.
              </Typography>
            </Box>

            {submitted ? (
              <Box textAlign="center">
                <Alert severity="success" sx={{ mb: 3, textAlign: 'left' }}>
                  If an account exists for <b>{email}</b>, you will receive a reset link shortly.
                </Alert>
                <Button
                  component={Link}
                  to="/login"
                  variant="contained"
                  fullWidth
                >
                  Back to Login
                </Button>
              </Box>
            ) : (
              <form onSubmit={handleSubmit}>
                <TextField
                  fullWidth
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  sx={{ mb: 3 }}
                  disabled={loading}
                />

                <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  size="large"
                  sx={{ mb: 2, py: 1.5 }}
                  disabled={loading}
                >
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </Button>

                <Button
                  component={Link}
                  to="/login"
                  color="inherit"
                  fullWidth
                  size="small"
                >
                  Back to Login
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
};

export default ForgotPasswordPage;

export const Head = () => <title>Forgot Password | Copy Trading Platform</title>;