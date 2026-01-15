/**
 * UI Actions
 * Actions for modals, loading, toasts, sidebar
 */

import { UI_ACTIONS } from '../../reducers/uiReducer';

/**
 * Open modal
 */
export const openModal = (modal, data = null) => ({
  type: UI_ACTIONS.OPEN_MODAL,
  payload: { modal, data },
});

/**
 * Close modal
 */
export const closeModal = (modal) => ({
  type: UI_ACTIONS.CLOSE_MODAL,
  payload: modal,
});

/**
 * Set loading state
 */
export const setLoading = (key, value) => ({
  type: UI_ACTIONS.SET_LOADING,
  payload: { key, value },
});

/**
 * Add toast notification
 */
export const addToast = (type, message, duration = 5000) => (dispatch) => {
  const id = Date.now();

  dispatch({
    type: UI_ACTIONS.ADD_TOAST,
    payload: { type, message, duration },
  });

  // Auto-remove toast after duration
  if (duration > 0) {
    setTimeout(() => {
      dispatch(removeToast(id));
    }, duration);
  }

  return id;
};

/**
 * Remove toast
 */
export const removeToast = (id) => ({
  type: UI_ACTIONS.REMOVE_TOAST,
  payload: id,
});

/**
 * Toggle sidebar
 */
export const toggleSidebar = () => ({
  type: UI_ACTIONS.TOGGLE_SIDEBAR,
});

/**
 * Set sidebar state
 */
export const setSidebar = (state) => ({
  type: UI_ACTIONS.SET_SIDEBAR,
  payload: state,
});

/**
 * Show success toast
 */
export const showSuccess = (message) => addToast('success', message);

/**
 * Show error toast
 */
export const showError = (message) => addToast('error', message);

/**
 * Show info toast
 */
export const showInfo = (message) => addToast('info', message);

/**
 * Show warning toast
 */
export const showWarning = (message) => addToast('warning', message);
