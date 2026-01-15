/**
 * UI Reducer
 * Handles UI state: modals, loading, toasts, sidebar
 */

const initialState = {
  modals: {
    login: false,
    register: false,
    subscribe: false,
    addAccount: false,
    confirm: false,
  },
  modalData: null,
  loading: {
    global: false,
    masters: false,
    subscriptions: false,
    accounts: false,
  },
  toasts: [],
  sidebar: {
    open: true,
    mobileOpen: false,
  },
};

// Action Types
export const UI_ACTIONS = {
  OPEN_MODAL: 'UI/OPEN_MODAL',
  CLOSE_MODAL: 'UI/CLOSE_MODAL',
  SET_LOADING: 'UI/SET_LOADING',
  ADD_TOAST: 'UI/ADD_TOAST',
  REMOVE_TOAST: 'UI/REMOVE_TOAST',
  TOGGLE_SIDEBAR: 'UI/TOGGLE_SIDEBAR',
  SET_SIDEBAR: 'UI/SET_SIDEBAR',
};

// Reducer
const uiReducer = (state = initialState, action) => {
  switch (action.type) {
    case UI_ACTIONS.OPEN_MODAL:
      return {
        ...state,
        modals: {
          ...state.modals,
          [action.payload.modal]: true,
        },
        modalData: action.payload.data || null,
      };

    case UI_ACTIONS.CLOSE_MODAL:
      return {
        ...state,
        modals: {
          ...state.modals,
          [action.payload]: false,
        },
        modalData: null,
      };

    case UI_ACTIONS.SET_LOADING:
      return {
        ...state,
        loading: {
          ...state.loading,
          [action.payload.key]: action.payload.value,
        },
      };

    case UI_ACTIONS.ADD_TOAST:
      return {
        ...state,
        toasts: [
          ...state.toasts,
          {
            id: Date.now(),
            ...action.payload,
          },
        ],
      };

    case UI_ACTIONS.REMOVE_TOAST:
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.payload),
      };

    case UI_ACTIONS.TOGGLE_SIDEBAR:
      return {
        ...state,
        sidebar: {
          ...state.sidebar,
          open: !state.sidebar.open,
        },
      };

    case UI_ACTIONS.SET_SIDEBAR:
      return {
        ...state,
        sidebar: {
          ...state.sidebar,
          ...action.payload,
        },
      };

    default:
      return state;
  }
};

export default uiReducer;
