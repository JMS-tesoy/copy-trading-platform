/**
 * Gatsby SSR Configuration
 * Same wrapper as browser for consistency
 */

import React from 'react';
import { Provider } from 'react-redux';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import store from './src/store';
import { darkTheme } from './src/services/theme';

export const wrapRootElement = ({ element }) => {
  return (
    <Provider store={store}>
      <ThemeProvider theme={darkTheme}>
        <CssBaseline />
        {element}
      </ThemeProvider>
    </Provider>
  );
};
