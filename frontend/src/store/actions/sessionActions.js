/**
 * Session Actions
 * Authentication-related action creators
 */

import apiClient from '../../services/tradeApiClient';
import { SESSION_ACTIONS } from '../../reducers/sessionReducer';
import { USER_ACTIONS } from '../../reducers/userReducer';

/**
 * Login with email/password
 */
export const login = (email, password) => async (dispatch) => {
  dispatch({ type: SESSION_ACTIONS.LOGIN_REQUEST });

  try {
    const response = await apiClient.login(email, password);

    dispatch({
      type: SESSION_ACTIONS.LOGIN_SUCCESS,
      payload: response.data,
    });

    return response;
  } catch (error) {
    dispatch({
      type: SESSION_ACTIONS.LOGIN_FAILURE,
      payload: error.message,
    });
    throw error;
  }
};

/**
 * Register new user
 */
export const register = (email, password, firstName, lastName) => async (dispatch) => {
  dispatch({ type: SESSION_ACTIONS.LOGIN_REQUEST });

  try {
    const response = await apiClient.register(email, password, firstName, lastName);

    // Auto-login after registration
    apiClient.setTokens(response.data.accessToken, response.data.refreshToken);

    dispatch({
      type: SESSION_ACTIONS.LOGIN_SUCCESS,
      payload: response.data,
    });

    return response;
  } catch (error) {
    dispatch({
      type: SESSION_ACTIONS.LOGIN_FAILURE,
      payload: error.message,
    });
    throw error;
  }
};

/**
 * Logout
 */
export const logout = () => async (dispatch) => {
  try {
    await apiClient.logout();
  } finally {
    dispatch({ type: SESSION_ACTIONS.LOGOUT });
    dispatch({ type: USER_ACTIONS.RESET });
  }
};

/**
 * Initialize session from stored tokens
 */
export const initSession = () => async (dispatch) => {
  const { token, refreshToken } = apiClient.loadTokens();

  if (!token) {
    return null;
  }

  dispatch({ type: SESSION_ACTIONS.LOGIN_REQUEST });

  try {
    const response = await apiClient.getMe();

    dispatch({
      type: SESSION_ACTIONS.LOGIN_SUCCESS,
      payload: {
        accessToken: token,
        refreshToken,
        user: response.data.user,
      },
    });

    return response;
  } catch (error) {
    // Token invalid, clear it
    apiClient.clearTokens();
    dispatch({ type: SESSION_ACTIONS.LOGOUT });
    return null;
  }
};

/**
 * Handle OAuth callback
 */
export const handleOAuthCallback = (accessToken, refreshToken) => async (dispatch) => {
  apiClient.setTokens(accessToken, refreshToken);

  dispatch({ type: SESSION_ACTIONS.LOGIN_REQUEST });

  try {
    const response = await apiClient.getMe();

    dispatch({
      type: SESSION_ACTIONS.LOGIN_SUCCESS,
      payload: {
        accessToken,
        refreshToken,
        user: response.data.user,
      },
    });

    return response;
  } catch (error) {
    apiClient.clearTokens();
    dispatch({
      type: SESSION_ACTIONS.LOGIN_FAILURE,
      payload: error.message,
    });
    throw error;
  }
};

/**
 * Clear auth error
 */
export const clearAuthError = () => ({
  type: SESSION_ACTIONS.CLEAR_ERROR,
});

/**
 * Set authenticated state manually (Required by usePasskey hook)
 */
export const setAuthenticated = (isAuthenticated) => ({
  type: SESSION_ACTIONS.SET_AUTHENTICATED || 'SESSION/SET_AUTHENTICATED',
  payload: isAuthenticated,
});

/**
 * Set user data manually (Required by usePasskey hook)
 */
export const setUserData = (user) => ({
  type: SESSION_ACTIONS.SET_USER || 'SESSION/SET_USER',
  payload: user,
});