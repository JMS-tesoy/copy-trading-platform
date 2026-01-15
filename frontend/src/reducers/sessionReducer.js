/**
 * Session Reducer
 * Handles authentication state
 */

const initialState = {
  token: null,
  refreshToken: null,
  userData: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

// Action Types
export const SESSION_ACTIONS = {
  LOGIN_REQUEST: 'SESSION/LOGIN_REQUEST',
  LOGIN_SUCCESS: 'SESSION/LOGIN_SUCCESS',
  LOGIN_FAILURE: 'SESSION/LOGIN_FAILURE',
  LOGOUT: 'SESSION/LOGOUT',
  REFRESH_TOKEN: 'SESSION/REFRESH_TOKEN',
  CLEAR_ERROR: 'SESSION/CLEAR_ERROR',
  SET_USER_DATA: 'SESSION/SET_USER_DATA',
};

// Reducer
const sessionReducer = (state = initialState, action) => {
  switch (action.type) {
    case SESSION_ACTIONS.LOGIN_REQUEST:
      return {
        ...state,
        loading: true,
        error: null,
      };

    case SESSION_ACTIONS.LOGIN_SUCCESS:
      return {
        ...state,
        loading: false,
        isAuthenticated: true,
        token: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
        userData: action.payload.user,
        error: null,
      };

    case SESSION_ACTIONS.LOGIN_FAILURE:
      return {
        ...state,
        loading: false,
        isAuthenticated: false,
        error: action.payload,
      };

    case SESSION_ACTIONS.LOGOUT:
      return {
        ...initialState,
      };

    case SESSION_ACTIONS.REFRESH_TOKEN:
      return {
        ...state,
        token: action.payload.accessToken,
        refreshToken: action.payload.refreshToken,
      };

    case SESSION_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };

    case SESSION_ACTIONS.SET_USER_DATA:
      return {
        ...state,
        userData: action.payload,
      };

    default:
      return state;
  }
};

export default sessionReducer;
