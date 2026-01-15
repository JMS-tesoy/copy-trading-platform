/**
 * Redux Selectors
 * Centralized state access patterns
 */

// ============================================================================
// SESSION SELECTORS
// ============================================================================

export const selectIsAuthenticated = (state) => state.session.isAuthenticated;
export const selectToken = (state) => state.session.token;
export const selectUserData = (state) => state.session.userData;
export const selectSessionLoading = (state) => state.session.loading;
export const selectSessionError = (state) => state.session.error;

// ============================================================================
// SETTINGS SELECTORS
// ============================================================================

// --- ADDED THIS LINE ---
export const selectSettings = (state) => state.settings; 
// -----------------------

export const selectTheme = (state) => state.settings.theme;
export const selectLanguage = (state) => state.settings.language;
export const selectNotifications = (state) => state.settings.notifications;
export const selectDefaultRiskPercent = (state) => state.settings.defaultRiskPercent;
export const selectDefaultLotMultiplier = (state) => state.settings.defaultLotMultiplier;

// ============================================================================
// UI SELECTORS
// ============================================================================

export const selectModal = (modal) => (state) => state.ui.modals[modal];
export const selectModalData = (state) => state.ui.modalData;
export const selectLoading = (key) => (state) => state.ui.loading[key];
export const selectGlobalLoading = (state) => state.ui.loading.global;
export const selectToasts = (state) => state.ui.toasts;
export const selectSidebar = (state) => state.ui.sidebar;

// ============================================================================
// USER SELECTORS
// ============================================================================

export const selectProfile = (state) => state.user.profile;
export const selectAccounts = (state) => state.user.accounts;
export const selectMasterAccounts = (state) => 
  state.user.accounts.filter((acc) => acc.isMaster);
export const selectFollowerAccounts = (state) => 
  state.user.accounts.filter((acc) => !acc.isMaster);
export const selectSubscriptions = (state) => state.user.subscriptions;
export const selectActiveSubscriptions = (state) => 
  state.user.subscriptions.filter((sub) => sub.status === 'ACTIVE');
export const selectMasterProfile = (state) => state.user.masterProfile;
export const selectUserLoading = (key) => (state) => state.user.loading[key];
export const selectUserError = (state) => state.user.error;

// ============================================================================
// VIEWS SELECTORS
// ============================================================================

// Dashboard
export const selectDashboardStats = (state) => state.views.dashboard.stats;
export const selectRecentTrades = (state) => state.views.dashboard.recentTrades;
export const selectEquityData = (state) => state.views.dashboard.equity;

// Masters
export const selectMastersList = (state) => state.views.masters.list;
export const selectSelectedMaster = (state) => state.views.masters.selected;
export const selectMastersFilters = (state) => state.views.masters.filters;
export const selectMastersPagination = (state) => state.views.masters.pagination;

// Trades
export const selectOpenTrades = (state) => state.views.trades.open;
export const selectTradeHistory = (state) => state.views.trades.history;
export const selectTradeFilters = (state) => state.views.trades.filters;

// ============================================================================
// COMPUTED SELECTORS
// ============================================================================

/**
 * Get total profit from all subscriptions
 */
export const selectTotalProfit = (state) => {
  return state.user.subscriptions.reduce(
    (total, sub) => total + Number(sub.totalProfit || 0),
    0
  );
};

/**
 * Get total trades from all subscriptions
 */
export const selectTotalTrades = (state) => {
  return state.user.subscriptions.reduce(
    (total, sub) => total + (sub.totalTrades || 0),
    0
  );
};

/**
 * Get account by ID
 */
export const selectAccountById = (id) => (state) => {
  return state.user.accounts.find((acc) => acc.id === id);
};

/**
 * Get subscription by ID
 */
export const selectSubscriptionById = (id) => (state) => {
  return state.user.subscriptions.find((sub) => sub.id === id);
};

/**
 * Get master by ID
 */
export const selectMasterById = (id) => (state) => {
  return state.views.masters.list.find((m) => m.id === id);
};