/**
 * User Reducer
 * Handles user-specific data: profile, accounts, subscriptions
 */

const initialState = {
  profile: null,
  accounts: [],
  subscriptions: [],
  masterProfile: null,
  loading: {
    profile: false,
    accounts: false,
    subscriptions: false,
  },
  error: null,
};

// Action Types
export const USER_ACTIONS = {
  // Profile
  SET_PROFILE: 'USER/SET_PROFILE',
  UPDATE_PROFILE: 'USER/UPDATE_PROFILE',
  
  // MT Accounts
  SET_ACCOUNTS: 'USER/SET_ACCOUNTS',
  ADD_ACCOUNT: 'USER/ADD_ACCOUNT',
  UPDATE_ACCOUNT: 'USER/UPDATE_ACCOUNT',
  REMOVE_ACCOUNT: 'USER/REMOVE_ACCOUNT',
  
  // Subscriptions
  SET_SUBSCRIPTIONS: 'USER/SET_SUBSCRIPTIONS',
  ADD_SUBSCRIPTION: 'USER/ADD_SUBSCRIPTION',
  UPDATE_SUBSCRIPTION: 'USER/UPDATE_SUBSCRIPTION',
  REMOVE_SUBSCRIPTION: 'USER/REMOVE_SUBSCRIPTION',
  
  // Master Profile
  SET_MASTER_PROFILE: 'USER/SET_MASTER_PROFILE',
  
  // Loading
  SET_LOADING: 'USER/SET_LOADING',
  SET_ERROR: 'USER/SET_ERROR',
  CLEAR_ERROR: 'USER/CLEAR_ERROR',
  
  // Reset
  RESET: 'USER/RESET',
};

// Reducer
const userReducer = (state = initialState, action) => {
  switch (action.type) {
    // Profile
    case USER_ACTIONS.SET_PROFILE:
      return {
        ...state,
        profile: action.payload,
      };

    case USER_ACTIONS.UPDATE_PROFILE:
      return {
        ...state,
        profile: {
          ...state.profile,
          ...action.payload,
        },
      };

    // MT Accounts
    case USER_ACTIONS.SET_ACCOUNTS:
      return {
        ...state,
        accounts: action.payload,
      };

    case USER_ACTIONS.ADD_ACCOUNT:
      return {
        ...state,
        accounts: [...state.accounts, action.payload],
      };

    case USER_ACTIONS.UPDATE_ACCOUNT:
      return {
        ...state,
        accounts: state.accounts.map((acc) =>
          acc.id === action.payload.id ? { ...acc, ...action.payload } : acc
        ),
      };

    case USER_ACTIONS.REMOVE_ACCOUNT:
      return {
        ...state,
        accounts: state.accounts.filter((acc) => acc.id !== action.payload),
      };

    // Subscriptions
    case USER_ACTIONS.SET_SUBSCRIPTIONS:
      return {
        ...state,
        subscriptions: action.payload,
      };

    case USER_ACTIONS.ADD_SUBSCRIPTION:
      return {
        ...state,
        subscriptions: [...state.subscriptions, action.payload],
      };

    case USER_ACTIONS.UPDATE_SUBSCRIPTION:
      return {
        ...state,
        subscriptions: state.subscriptions.map((sub) =>
          sub.id === action.payload.id ? { ...sub, ...action.payload } : sub
        ),
      };

    case USER_ACTIONS.REMOVE_SUBSCRIPTION:
      return {
        ...state,
        subscriptions: state.subscriptions.filter((sub) => sub.id !== action.payload),
      };

    // Master Profile
    case USER_ACTIONS.SET_MASTER_PROFILE:
      return {
        ...state,
        masterProfile: action.payload,
      };

    // Loading
    case USER_ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: {
          ...state.loading,
          [action.payload.key]: action.payload.value,
        },
      };

    case USER_ACTIONS.SET_ERROR:
      return {
        ...state,
        error: action.payload,
      };

    case USER_ACTIONS.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };

    // Reset
    case USER_ACTIONS.RESET:
      return initialState;

    default:
      return state;
  }
};

export default userReducer;
