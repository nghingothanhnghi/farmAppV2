import axios from 'axios';
import { API_BASE_URL } from '../config/constants';


// Axios interceptors live outside React, so we use a small callback
// registry to let AuthContext hook into 401 responses.
type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

export const setUnauthorizedHandler = (handler: UnauthorizedHandler | null) => {
  onUnauthorized = handler;
};

// Multi-tenant 403s, handled once here (like the 401 above) and surfaced by AuthContext:
//  - "This tenant is suspended"        -> clear the session, show the suspended screen
//  - "... module ... not enabled ..."  -> friendly "not enabled for your organisation" page
type VoidHandler = () => void;
let onTenantSuspended: VoidHandler | null = null;
let onModuleDisabled: VoidHandler | null = null;

export const setTenantSuspendedHandler = (handler: VoidHandler | null) => {
  onTenantSuspended = handler;
};
export const setModuleDisabledHandler = (handler: VoidHandler | null) => {
  onModuleDisabled = handler;
};

/** True for the 403 the backend sends when the caller's tenant is suspended. */
export const isTenantSuspendedDetail = (detail: unknown): boolean =>
  typeof detail === 'string' && /tenant is suspended/i.test(detail);

/** True for the 403 the backend sends when a business module is not enabled for the tenant. */
export const isModuleDisabledDetail = (detail: unknown): boolean =>
  typeof detail === 'string' && /module/i.test(detail) && /not enabled/i.test(detail);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor for adding auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for handling errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle specific error codes
    if (error.response?.status === 401) {
      const url: string = error.config?.url || '';

      // Don't trigger the global "session expired" flow for the login
      // request itself — a 401 there just means wrong credentials.
      const isLoginRequest = url.includes('/auth/login');
      if (!isLoginRequest) {
        onUnauthorized?.();
      }
    }

    if (error.response?.status === 403) {
      const detail = error.response?.data?.detail;
      if (isTenantSuspendedDetail(detail)) {
        onTenantSuspended?.();
      } else if (isModuleDisabledDetail(detail)) {
        onModuleDisabled?.();
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;