/**
 * 404 Page
 */

import React from 'react';
import { Link } from 'gatsby';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';

import HomeIcon from '@mui/icons-material/Home';

const NotFoundPage = () => {
  return (
    <Box
      display="flex"
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      minHeight="100vh"
      bgcolor="background.default"
      textAlign="center"
      p={3}
    >
      <Typography
        variant="h1"
        fontWeight="bold"
        sx={{
          fontSize: { xs: '6rem', md: '10rem' },
          background: 'linear-gradient(90deg, #7B68EE, #00D4AA)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}
      >
        404
      </Typography>
      
      <Typography variant="h5" color="text.secondary" mb={4}>
        Oops! Page not found.
      </Typography>
      
      <Typography variant="body1" color="text.secondary" mb={4} maxWidth={400}>
        The page you're looking for doesn't exist or has been moved.
      </Typography>
      
      <Button
        component={Link}
        to="/"
        variant="contained"
        startIcon={<HomeIcon />}
        size="large"
      >
        Go Home
      </Button>
    </Box>
  );
};

export default NotFoundPage;

export const Head = () => <title>Page Not Found | Copy Trading Platform</title>;
