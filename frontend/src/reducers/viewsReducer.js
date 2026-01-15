/**
 * Views Reducer
 * Handles page-specific data: dashboard, masters, trades
 */

const initialState = {
  dashboard: {
    stats: null,
    recentTrades: [],
    equity: [],
  },
  masters: {
    list: [],
    selected: null,
    filters: {
      sortBy: 'profit',
      minWinRate: 0,
    },
    pagination: {
      total: 0,
      limit: 20,
      offset: 0,
    },
  },
  trades: {
    open: [],
    history: [],
    filters: {
      symbol: '',
      dateFrom: null,
      dateTo: null,
    },
  },
};

// Action Types
export const VIEWS_ACTIONS = {
  // Dashboard
  SET_DASHBOARD_STATS: 'VIEWS/SET_DASHBOARD_STATS',
  SET_RECENT_TRADES: 'VIEWS/SET_RECENT_TRADES',
  SET_EQUITY_DATA: 'VIEWS/SET_EQUITY_DATA',
  
  // Masters
  SET_MASTERS_LIST: 'VIEWS/SET_MASTERS_LIST',
  SET_SELECTED_MASTER: 'VIEWS/SET_SELECTED_MASTER',
  SET_MASTERS_FILTERS: 'VIEWS/SET_MASTERS_FILTERS',
  SET_MASTERS_PAGINATION: 'VIEWS/SET_MASTERS_PAGINATION',
  
  // Trades
  SET_OPEN_TRADES: 'VIEWS/SET_OPEN_TRADES',
  SET_TRADE_HISTORY: 'VIEWS/SET_TRADE_HISTORY',
  ADD_TRADE: 'VIEWS/ADD_TRADE',
  UPDATE_TRADE: 'VIEWS/UPDATE_TRADE',
  REMOVE_TRADE: 'VIEWS/REMOVE_TRADE',
  SET_TRADE_FILTERS: 'VIEWS/SET_TRADE_FILTERS',
  
  // Reset
  RESET_VIEW: 'VIEWS/RESET_VIEW',
};

// Reducer
const viewsReducer = (state = initialState, action) => {
  switch (action.type) {
    // Dashboard
    case VIEWS_ACTIONS.SET_DASHBOARD_STATS:
      return {
        ...state,
        dashboard: {
          ...state.dashboard,
          stats: action.payload,
        },
      };

    case VIEWS_ACTIONS.SET_RECENT_TRADES:
      return {
        ...state,
        dashboard: {
          ...state.dashboard,
          recentTrades: action.payload,
        },
      };

    case VIEWS_ACTIONS.SET_EQUITY_DATA:
      return {
        ...state,
        dashboard: {
          ...state.dashboard,
          equity: action.payload,
        },
      };

    // Masters
    case VIEWS_ACTIONS.SET_MASTERS_LIST:
      return {
        ...state,
        masters: {
          ...state.masters,
          list: action.payload,
        },
      };

    case VIEWS_ACTIONS.SET_SELECTED_MASTER:
      return {
        ...state,
        masters: {
          ...state.masters,
          selected: action.payload,
        },
      };

    case VIEWS_ACTIONS.SET_MASTERS_FILTERS:
      return {
        ...state,
        masters: {
          ...state.masters,
          filters: {
            ...state.masters.filters,
            ...action.payload,
          },
        },
      };

    case VIEWS_ACTIONS.SET_MASTERS_PAGINATION:
      return {
        ...state,
        masters: {
          ...state.masters,
          pagination: {
            ...state.masters.pagination,
            ...action.payload,
          },
        },
      };

    // Trades
    case VIEWS_ACTIONS.SET_OPEN_TRADES:
      return {
        ...state,
        trades: {
          ...state.trades,
          open: action.payload,
        },
      };

    case VIEWS_ACTIONS.SET_TRADE_HISTORY:
      return {
        ...state,
        trades: {
          ...state.trades,
          history: action.payload,
        },
      };

    case VIEWS_ACTIONS.ADD_TRADE:
      return {
        ...state,
        trades: {
          ...state.trades,
          open: [...state.trades.open, action.payload],
        },
      };

    case VIEWS_ACTIONS.UPDATE_TRADE:
      return {
        ...state,
        trades: {
          ...state.trades,
          open: state.trades.open.map((t) =>
            t.id === action.payload.id ? { ...t, ...action.payload } : t
          ),
        },
      };

    case VIEWS_ACTIONS.REMOVE_TRADE:
      return {
        ...state,
        trades: {
          ...state.trades,
          open: state.trades.open.filter((t) => t.id !== action.payload),
        },
      };

    case VIEWS_ACTIONS.SET_TRADE_FILTERS:
      return {
        ...state,
        trades: {
          ...state.trades,
          filters: {
            ...state.trades.filters,
            ...action.payload,
          },
        },
      };

    // Reset
    case VIEWS_ACTIONS.RESET_VIEW:
      return {
        ...state,
        [action.payload]: initialState[action.payload],
      };

    default:
      return state;
  }
};

export default viewsReducer;
