/**
 * API Client Service
 * Singleton pattern with JWT management
 */

class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiError';
  }
}

class TradeApiClient {
  constructor() {
    this.baseUrl = process.env.GATSBY_API_URL || 'http://localhost:3001/api';
    this.token = null;
    this.refreshToken = null;
    this.onTokenRefresh = null;
    this.onAuthError = null;
  }

  /**
   * Set authentication tokens
   */
  setTokens(accessToken, refreshToken) {
    this.token = accessToken;
    this.refreshToken = refreshToken;
    
    // Persist to localStorage
    if (typeof window !== 'undefined') {
      if (accessToken) {
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', refreshToken);
      } else {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      }
    }
  }

  /**
   * Load tokens from localStorage
   */
  loadTokens() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('accessToken');
      this.refreshToken = localStorage.getItem('refreshToken');
    }
    return { token: this.token, refreshToken: this.refreshToken };
  }

  /**
   * Clear tokens (logout)
   */
  clearTokens() {
    this.token = null;
    this.refreshToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
  }

  /**
   * Set callback for token refresh
   */
  setOnTokenRefresh(callback) {
    this.onTokenRefresh = callback;
  }

  /**
   * Set callback for auth errors
   */
  setOnAuthError(callback) {
    this.onAuthError = callback;
  }

  /**
   * Get headers for requests
   */
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    return headers;
  }

  /**
   * Make HTTP request
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    
    const config = {
      headers: this.getHeaders(),
      ...options,
    };

    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        // Handle token expiration
        if (response.status === 401 && data.code === 'TOKEN_EXPIRED') {
          const refreshed = await this.tryRefreshToken();
          if (refreshed) {
            // Retry original request with new token
            config.headers = this.getHeaders();
            const retryResponse = await fetch(url, config);
            return retryResponse.json();
          }
        }

        throw new ApiError(response.status, data.error || 'Request failed', data.code);
      }

      return data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(0, error.message, 'NETWORK_ERROR');
    }
  }

  /**
   * Try to refresh access token
   */
  async tryRefreshToken() {
    if (!this.refreshToken) {
      this.handleAuthError();
      return false;
    }

    try {
      const response = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: this.refreshToken }),
      });

      if (!response.ok) {
        this.handleAuthError();
        return false;
      }

      const data = await response.json();
      this.setTokens(data.data.accessToken, data.data.refreshToken);

      if (this.onTokenRefresh) {
        this.onTokenRefresh(data.data);
      }

      return true;
    } catch (error) {
      this.handleAuthError();
      return false;
    }
  }

  /**
   * Handle authentication errors
   */
  handleAuthError() {
    this.clearTokens();
    if (this.onAuthError) {
      this.onAuthError();
    }
  }

  // ============================================================================
  // AUTH ENDPOINTS
  // ============================================================================

  async register(email, password, firstName, lastName) {
    return this.request('/auth/register', {
      method: 'POST',
      body: { email, password, firstName, lastName },
    });
  }

  async login(email, password) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    if (response.success) {
      this.setTokens(response.data.accessToken, response.data.refreshToken);
    }

    return response;
  }

  async logout() {
    try {
      await this.request('/auth/logout', {
        method: 'POST',
        body: { refreshToken: this.refreshToken },
      });
    } finally {
      this.clearTokens();
    }
  }

  async getMe() {
    return this.request('/auth/me');
  }

  // ============================================================================
  // ACCOUNTS ENDPOINTS
  // ============================================================================

  async getAccounts() {
    return this.request('/accounts');
  }

  async createAccount(data) {
    return this.request('/accounts', {
      method: 'POST',
      body: data,
    });
  }

  async getAccount(id) {
    return this.request(`/accounts/${id}`);
  }

  async regenerateToken(id) {
    return this.request(`/accounts/${id}/regenerate-token`, {
      method: 'POST',
    });
  }

  async deleteAccount(id) {
    return this.request(`/accounts/${id}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // MASTERS ENDPOINTS
  // ============================================================================

  async getMasters(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/masters${query ? `?${query}` : ''}`);
  }

  async getMaster(id) {
    return this.request(`/masters/${id}`);
  }

  async getMasterStats(id) {
    return this.request(`/masters/${id}/stats`);
  }

  async createMasterProfile(data) {
    return this.request('/masters', {
      method: 'POST',
      body: data,
    });
  }

  async updateMasterProfile(id, data) {
    return this.request(`/masters/${id}`, {
      method: 'PATCH',
      body: data,
    });
  }

  // ============================================================================
  // SUBSCRIPTIONS ENDPOINTS
  // ============================================================================

  async getSubscriptions() {
    return this.request('/subscriptions');
  }

  async createSubscription(data) {
    return this.request('/subscriptions', {
      method: 'POST',
      body: data,
    });
  }

  async getSubscription(id) {
    return this.request(`/subscriptions/${id}`);
  }

  async updateSubscription(id, data) {
    return this.request(`/subscriptions/${id}`, {
      method: 'PATCH',
      body: data,
    });
  }

  async pauseSubscription(id) {
    return this.request(`/subscriptions/${id}/pause`, {
      method: 'POST',
    });
  }

  async resumeSubscription(id) {
    return this.request(`/subscriptions/${id}/resume`, {
      method: 'POST',
    });
  }

  async cancelSubscription(id) {
    return this.request(`/subscriptions/${id}`, {
      method: 'DELETE',
    });
  }
}

// Export singleton instance
const apiClient = new TradeApiClient();
export { apiClient, ApiError };
export default apiClient;
