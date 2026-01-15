/**
 * Custom Hooks
 * Reusable hooks for common patterns
 */

import { useState, useEffect, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import * as selectors from '../store/selectors';

/**
 * Hook for authentication state
 */
export const useAuth = () => {
  const isAuthenticated = useSelector(selectors.selectIsAuthenticated);
  const userData = useSelector(selectors.selectUserData);
  const loading = useSelector(selectors.selectSessionLoading);
  const error = useSelector(selectors.selectSessionError);

  return {
    isAuthenticated,
    user: userData,
    loading,
    error,
  };
};

/**
 * Hook for MT accounts
 */
export const useAccounts = () => {
  const accounts = useSelector(selectors.selectAccounts);
  const masterAccounts = useSelector(selectors.selectMasterAccounts);
  const followerAccounts = useSelector(selectors.selectFollowerAccounts);
  const loading = useSelector(selectors.selectUserLoading('accounts'));

  return {
    accounts,
    masterAccounts,
    followerAccounts,
    loading,
  };
};

/**
 * Hook for subscriptions
 */
export const useSubscriptions = () => {
  const subscriptions = useSelector(selectors.selectSubscriptions);
  const activeSubscriptions = useSelector(selectors.selectActiveSubscriptions);
  const loading = useSelector(selectors.selectUserLoading('subscriptions'));
  const totalProfit = useSelector(selectors.selectTotalProfit);
  const totalTrades = useSelector(selectors.selectTotalTrades);

  return {
    subscriptions,
    activeSubscriptions,
    loading,
    totalProfit,
    totalTrades,
  };
};

/**
 * Hook for masters list
 */
export const useMasters = () => {
  const masters = useSelector(selectors.selectMastersList);
  const selectedMaster = useSelector(selectors.selectSelectedMaster);
  const filters = useSelector(selectors.selectMastersFilters);
  const pagination = useSelector(selectors.selectMastersPagination);
  const loading = useSelector(selectors.selectLoading('masters'));

  return {
    masters,
    selectedMaster,
    filters,
    pagination,
    loading,
  };
};

/**
 * Hook for modals
 */
export const useModal = (modalName) => {
  const dispatch = useDispatch();
  const isOpen = useSelector(selectors.selectModal(modalName));
  const modalData = useSelector(selectors.selectModalData);

  const open = useCallback(
    (data = null) => {
      dispatch({
        type: 'UI/OPEN_MODAL',
        payload: { modal: modalName, data },
      });
    },
    [dispatch, modalName]
  );

  const close = useCallback(() => {
    dispatch({
      type: 'UI/CLOSE_MODAL',
      payload: modalName,
    });
  }, [dispatch, modalName]);

  return {
    isOpen,
    data: modalData,
    open,
    close,
  };
};

/**
 * Hook for toasts
 */
export const useToast = () => {
  const dispatch = useDispatch();
  const toasts = useSelector(selectors.selectToasts);

  const show = useCallback(
    (type, message, duration = 5000) => {
      const id = Date.now();

      dispatch({
        type: 'UI/ADD_TOAST',
        payload: { id, type, message },
      });

      if (duration > 0) {
        setTimeout(() => {
          dispatch({
            type: 'UI/REMOVE_TOAST',
            payload: id,
          });
        }, duration);
      }

      return id;
    },
    [dispatch]
  );

  const dismiss = useCallback(
    (id) => {
      dispatch({
        type: 'UI/REMOVE_TOAST',
        payload: id,
      });
    },
    [dispatch]
  );

  return {
    toasts,
    show,
    dismiss,
    success: (msg) => show('success', msg),
    error: (msg) => show('error', msg),
    info: (msg) => show('info', msg),
    warning: (msg) => show('warning', msg),
  };
};

/**
 * Hook for async data fetching
 */
export const useFetch = (fetchFn, { autoFetch = true, deps = [] } = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetch = useCallback(async (...args) => {
    setLoading(true);
    setError(null);

    try {
      const result = await fetchFn(...args);
      setData(result);
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [fetchFn]);

  useEffect(() => {
    if (autoFetch) {
      fetch();
    }
  }, [autoFetch, ...deps]);

  return {
    data,
    loading,
    error,
    refetch: fetch,
  };
};

/**
 * Hook for sidebar state
 */
export const useSidebar = () => {
  const dispatch = useDispatch();
  const sidebar = useSelector(selectors.selectSidebar);

  const toggle = useCallback(() => {
    dispatch({ type: 'UI/TOGGLE_SIDEBAR' });
  }, [dispatch]);

  const setOpen = useCallback(
    (open) => {
      dispatch({
        type: 'UI/SET_SIDEBAR',
        payload: { open },
      });
    },
    [dispatch]
  );

  return {
    ...sidebar,
    toggle,
    setOpen,
  };
};

/**
 * Hook for local storage
 */
export const useLocalStorage = (key, initialValue) => {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value) => {
      try {
        const valueToStore = value instanceof Function ? value(storedValue) : value;
        setStoredValue(valueToStore);

        if (typeof window !== 'undefined') {
          window.localStorage.setItem(key, JSON.stringify(valueToStore));
        }
      } catch (error) {
        console.error('Error saving to localStorage:', error);
      }
    },
    [key, storedValue]
  );

  return [storedValue, setValue];
};

export { default as usePasskey, isPasskeySupported, isPlatformAuthenticatorAvailable } from './usePasskey';

export default {
  useAuth,
  useAccounts,
  useSubscriptions,
  useMasters,
  useModal,
  useToast,
  useFetch,
  useSidebar,
  useLocalStorage,
};
