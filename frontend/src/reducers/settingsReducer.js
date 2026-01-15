/**
 * Settings Reducer
 * Handles app settings and preferences
 */

const initialState = {
  theme: 'dark',
  language: 'en',
  notifications: {
    email: true,
    push: true,
    trades: true,
  },
  defaultRiskPercent: 1,
  defaultLotMultiplier: 1,
};

// Action Types
export const SETTINGS_ACTIONS = {
  SET_THEME: 'SETTINGS/SET_THEME',
  SET_LANGUAGE: 'SETTINGS/SET_LANGUAGE',
  UPDATE_NOTIFICATIONS: 'SETTINGS/UPDATE_NOTIFICATIONS',
  UPDATE_DEFAULTS: 'SETTINGS/UPDATE_DEFAULTS',
  LOAD_SETTINGS: 'SETTINGS/LOAD_SETTINGS',
};

// Reducer
const settingsReducer = (state = initialState, action) => {
  switch (action.type) {
    case SETTINGS_ACTIONS.SET_THEME:
      return {
        ...state,
        theme: action.payload,
      };

    case SETTINGS_ACTIONS.SET_LANGUAGE:
      return {
        ...state,
        language: action.payload,
      };

    case SETTINGS_ACTIONS.UPDATE_NOTIFICATIONS:
      return {
        ...state,
        notifications: {
          ...state.notifications,
          ...action.payload,
        },
      };

    case SETTINGS_ACTIONS.UPDATE_DEFAULTS:
      return {
        ...state,
        ...action.payload,
      };

    case SETTINGS_ACTIONS.LOAD_SETTINGS:
      return {
        ...state,
        ...action.payload,
      };

    default:
      return state;
  }
};

export default settingsReducer;
