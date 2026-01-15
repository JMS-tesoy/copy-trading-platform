/**
 * Views Actions
 * Actions for page-specific data
 */

import apiClient from '../../services/tradeApiClient';
import { VIEWS_ACTIONS } from '../../reducers/viewsReducer';
import { UI_ACTIONS } from '../../reducers/uiReducer';

// ============================================================================
// MASTERS
// ============================================================================

/**
 * Fetch masters list
 */
export const fetchMasters = (params = {}) => async (dispatch) => {
  dispatch({
    type: UI_ACTIONS.SET_LOADING,
    payload: { key: 'masters', value: true },
  });

  try {
    const response = await apiClient.getMasters(params);

    dispatch({
      type: VIEWS_ACTIONS.SET_MASTERS_LIST,
      payload: response.data.masters,
    });

    dispatch({
      type: VIEWS_ACTIONS.SET_MASTERS_PAGINATION,
      payload: response.data.pagination,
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
  } finally {
    dispatch({
      type: UI_ACTIONS.SET_LOADING,
      payload: { key: 'masters', value: false },
    });
  }
};

/**
 * Fetch single master
 */
export const fetchMaster = (id) => async (dispatch) => {
  dispatch({
    type: UI_ACTIONS.SET_LOADING,
    payload: { key: 'masters', value: true },
  });

  try {
    const response = await apiClient.getMaster(id);

    dispatch({
      type: VIEWS_ACTIONS.SET_SELECTED_MASTER,
      payload: response.data.master,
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
  } finally {
    dispatch({
      type: UI_ACTIONS.SET_LOADING,
      payload: { key: 'masters', value: false },
    });
  }
};

/**
 * Set masters filters
 */
export const setMastersFilters = (filters) => ({
  type: VIEWS_ACTIONS.SET_MASTERS_FILTERS,
  payload: filters,
});

/**
 * Clear selected master
 */
export const clearSelectedMaster = () => ({
  type: VIEWS_ACTIONS.SET_SELECTED_MASTER,
  payload: null,
});

// ============================================================================
// DASHBOARD
// ============================================================================

/**
 * Set dashboard stats
 */
export const setDashboardStats = (stats) => ({
  type: VIEWS_ACTIONS.SET_DASHBOARD_STATS,
  payload: stats,
});

/**
 * Set recent trades
 */
export const setRecentTrades = (trades) => ({
  type: VIEWS_ACTIONS.SET_RECENT_TRADES,
  payload: trades,
});

/**
 * Set equity data
 */
export const setEquityData = (data) => ({
  type: VIEWS_ACTIONS.SET_EQUITY_DATA,
  payload: data,
});

// ============================================================================
// TRADES
// ============================================================================

/**
 * Set open trades
 */
export const setOpenTrades = (trades) => ({
  type: VIEWS_ACTIONS.SET_OPEN_TRADES,
  payload: trades,
});

/**
 * Add trade (from WebSocket)
 */
export const addTrade = (trade) => ({
  type: VIEWS_ACTIONS.ADD_TRADE,
  payload: trade,
});

/**
 * Update trade
 */
export const updateTrade = (trade) => ({
  type: VIEWS_ACTIONS.UPDATE_TRADE,
  payload: trade,
});

/**
 * Remove trade
 */
export const removeTrade = (tradeId) => ({
  type: VIEWS_ACTIONS.REMOVE_TRADE,
  payload: tradeId,
});

/**
 * Set trade history
 */
export const setTradeHistory = (trades) => ({
  type: VIEWS_ACTIONS.SET_TRADE_HISTORY,
  payload: trades,
});

/**
 * Set trade filters
 */
export const setTradeFilters = (filters) => ({
  type: VIEWS_ACTIONS.SET_TRADE_FILTERS,
  payload: filters,
});

/**
 * Reset view
 */
export const resetView = (view) => ({
  type: VIEWS_ACTIONS.RESET_VIEW,
  payload: view,
});
