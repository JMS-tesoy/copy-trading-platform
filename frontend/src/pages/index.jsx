/**
 * Landing Page
 */

import React, { useEffect } from 'react';
import { navigate } from 'gatsby';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';

import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import SecurityIcon from '@mui/icons-material/Security';
import SpeedIcon from '@mui/icons-material/Speed';
import GroupIcon from '@mui/icons-material/Group';

import { useAuth } from '../hooks';

const features = [
  {
    icon: <TrendingUpIcon sx={{ fontSize: 48 }} />,
    title: 'Copy Expert Traders',
    description: 'Follow top-performing signal providers and automatically copy their trades to your MT4/MT5 account.',
  },
  {
    icon: <SecurityIcon sx={{ fontSize: 48 }} />,
    title: 'Risk Management',
    description: 'Set your own lot sizes, maximum trades, and daily loss limits. Stay in control of your capital.',
  },
  {
    icon: <SpeedIcon sx={{ fontSize: 48 }} />,
    title: 'Real-Time Execution',
    description: 'Signals are transmitted instantly. No delays, no missed opportunities.',
  },
  {
    icon: <GroupIcon sx={{ fontSize: 48 }} />,
    title: 'Become a Master',
    description: 'Share your trading signals and earn profit share from followers. Build your trading business.',
  },
];

const IndexPage = () => {
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/app/dashboard');
    }
  }, [isAuthenticated]);

  return (
    <Box bgcolor="background.default" minHeight="100vh">
      {/* Hero Section */}
      <Box
        sx={{
          background: 'linear-gradient(135deg, #0A0D14 0%, #1A1F2E 100%)',
          py: { xs: 8, md: 16 },
          textAlign: 'center',
        }}
      >
        <Container maxWidth="md">
          <Typography
            variant="h2"
            fontWeight="bold"
            mb={3}
            sx={{
              background: 'linear-gradient(90deg, #7B68EE, #00D4AA)',
              backgroundClip: 'text',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Copy Trading Platform
          </Typography>
          <Typography variant="h5" color="text.secondary" mb={5}>
            Follow successful traders. Copy their trades automatically.
            <br />
            Start earning from day one.
          </Typography>
          <Box display="flex" gap={2} justifyContent="center">
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/register')}
            >
              Get Started Free
            </Button>
            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate('/login')}
            >
              Sign In
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 10 }}>
        <Typography variant="h3" fontWeight="bold" textAlign="center" mb={6}>
          Why Choose Us?
        </Typography>
        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card
                sx={{
                  height: '100%',
                  textAlign: 'center',
                  transition: 'transform 0.2s',
                  '&:hover': {
                    transform: 'translateY(-8px)',
                  },
                }}
              >
                <CardContent sx={{ p: 4 }}>
                  <Box color="primary.main" mb={2}>
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" fontWeight="bold" mb={2}>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* CTA Section */}
      <Box
        sx={{
          bgcolor: 'background.paper',
          py: 10,
          textAlign: 'center',
        }}
      >
        <Container maxWidth="sm">
          <Typography variant="h4" fontWeight="bold" mb={3}>
            Ready to Start?
          </Typography>
          <Typography variant="body1" color="text.secondary" mb={4}>
            Join thousands of traders who are already copying the best signal
            providers. No experience required.
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={() => navigate('/register')}
          >
            Create Free Account
          </Button>
        </Container>
      </Box>

      {/* Footer */}
      <Box
        sx={{
          bgcolor: 'background.default',
          py: 4,
          borderTop: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Container>
          <Typography variant="body2" color="text.secondary" textAlign="center">
            © {new Date().getFullYear()} Copy Trading Platform. All rights reserved.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
};

export default IndexPage;

export const Head = () => <title>Copy Trading Platform | Follow Expert Traders</title>;
