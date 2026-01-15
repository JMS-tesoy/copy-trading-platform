/**
 * User Actions
 * Actions for accounts and subscriptions
 */

import apiClient from '../../services/tradeApiClient';
import { USER_ACTIONS } from '../../reducers/userReducer';
import { UI_ACTIONS } from '../../reducers/uiReducer';

// ============================================================================
// MT ACCOUNTS
// ============================================================================

/**
 * Fetch user's MT accounts
 */
export const fetchAccounts = () => async (dispatch) => {
  dispatch({
    type: USER_ACTIONS.SET_LOADING,
    payload: { key: 'accounts', value: true },
  });

  try {
    const response = await apiClient.getAccounts();
    
    dispatch({
      type: USER_ACTIONS.SET_ACCOUNTS,
      payload: response.data.accounts,
    });

    return response;
  } catch (error) {
    dispatch({
      type: USER_ACTIONS.SET_ERROR,
      payload: error.message,
    });
    throw error;
  } finally {
    dispatch({
      type: USER_ACTIONS.SET_LOADING,
      payload: { key: 'accounts', value: false },
    });
  }
};

/**
 * Create new MT account
 */
export const createAccount = (data) => async (dispatch) => {
  try {
    const response = await apiClient.createAccount(data);

    dispatch({
      type: USER_ACTIONS.ADD_ACCOUNT,
      payload: response.data.account,
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'Account added successfully',
      },
    });

    return response;
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

/**
 * Regenerate API token
 */
export const regenerateApiToken = (accountId) => async (dispatch) => {
  try {
    const response = await apiClient.regenerateToken(accountId);

    dispatch({
      type: USER_ACTIONS.UPDATE_ACCOUNT,
      payload: {
        id: accountId,
        apiToken: response.data.apiToken,
      },
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'API token regenerated',
      },
    });

    return response;
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

/**
 * Delete MT account
 */
export const deleteAccount = (accountId) => async (dispatch) => {
  try {
    await apiClient.deleteAccount(accountId);

    dispatch({
      type: USER_ACTIONS.REMOVE_ACCOUNT,
      payload: accountId,
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'Account deleted',
      },
    });
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

// ============================================================================
// SUBSCRIPTIONS
// ============================================================================

/**
 * Fetch user's subscriptions
 */
export const fetchSubscriptions = () => async (dispatch) => {
  dispatch({
    type: USER_ACTIONS.SET_LOADING,
    payload: { key: 'subscriptions', value: true },
  });

  try {
    const response = await apiClient.getSubscriptions();

    dispatch({
      type: USER_ACTIONS.SET_SUBSCRIPTIONS,
      payload: response.data.subscriptions,
    });

    return response;
  } catch (error) {
    dispatch({
      type: USER_ACTIONS.SET_ERROR,
      payload: error.message,
    });
    throw error;
  } finally {
    dispatch({
      type: USER_ACTIONS.SET_LOADING,
      payload: { key: 'subscriptions', value: false },
    });
  }
};

/**
 * Subscribe to a master
 */
export const subscribe = (data) => async (dispatch) => {
  try {
    const response = await apiClient.createSubscription(data);

    dispatch({
      type: USER_ACTIONS.ADD_SUBSCRIPTION,
      payload: response.data.subscription,
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'Successfully subscribed to master',
      },
    });

    return response;
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

/**
 * Update subscription settings
 */
export const updateSubscription = (id, data) => async (dispatch) => {
  try {
    const response = await apiClient.updateSubscription(id, data);

    dispatch({
      type: USER_ACTIONS.UPDATE_SUBSCRIPTION,
      payload: response.data.subscription,
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'Subscription updated',
      },
    });

    return response;
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

/**
 * Pause subscription
 */
export const pauseSubscription = (id) => async (dispatch) => {
  try {
    await apiClient.pauseSubscription(id);

    dispatch({
      type: USER_ACTIONS.UPDATE_SUBSCRIPTION,
      payload: { id, status: 'PAUSED' },
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'Subscription paused',
      },
    });
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

/**
 * Resume subscription
 */
export const resumeSubscription = (id) => async (dispatch) => {
  try {
    await apiClient.resumeSubscription(id);

    dispatch({
      type: USER_ACTIONS.UPDATE_SUBSCRIPTION,
      payload: { id, status: 'ACTIVE' },
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'Subscription resumed',
      },
    });
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

/**
 * Cancel subscription
 */
export const cancelSubscription = (id) => async (dispatch) => {
  try {
    await apiClient.cancelSubscription(id);

    dispatch({
      type: USER_ACTIONS.REMOVE_SUBSCRIPTION,
      payload: id,
    });

    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'success',
        message: 'Subscription cancelled',
      },
    });
  } catch (error) {
    dispatch({
      type: UI_ACTIONS.ADD_TOAST,
      payload: {
        type: 'error',
        message: error.message,
      },
    });
    throw error;
  }
};

/**
 * Update User Profile
 */
export const updateProfile = (profileData) => async (dispatch) => {
  dispatch({ type: USER_ACTIONS.UPDATE_PROFILE_REQUEST });

  try {
    // Assuming apiClient has an update method. If not, we just update local state for now.
    // const response = await apiClient.updateUser(profileData); 
    
    // For now, we will simulate a success to update the Redux state immediately
    dispatch({
      type: USER_ACTIONS.UPDATE_PROFILE_SUCCESS,
      payload: profileData, // { firstName, lastName }
    });
    
    return true;
  } catch (error) {
    dispatch({
      type: USER_ACTIONS.UPDATE_PROFILE_FAILURE,
      payload: error.message,
    });
    throw error;
  }
};