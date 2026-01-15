/**
 * Redux Store Configuration
 * 5-slice architecture: session, settings, ui, user, views
 */

import { createStore, applyMiddleware, combineReducers } from 'redux';
import { thunk } from 'redux-thunk';

// Import reducers
import sessionReducer from '../reducers/sessionReducer';
import settingsReducer from '../reducers/settingsReducer';
import uiReducer from '../reducers/uiReducer';
import userReducer from '../reducers/userReducer';
import viewsReducer from '../reducers/viewsReducer';

// Combine reducers
const rootReducer = combineReducers({
  session: sessionReducer,
  settings: settingsReducer,
  ui: uiReducer,
  user: userReducer,
  views: viewsReducer,
});

// Create store with middleware
const store = createStore(
  rootReducer,
  applyMiddleware(thunk)
);

export default store;
