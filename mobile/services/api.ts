import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

// IMPORTANT: Set EXPO_PUBLIC_API_URL to your computer's local IP before running.
// Example: export EXPO_PUBLIC_API_URL=http://192.168.1.42:8000/api
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api').replace(/\/$/, '') + '/';

let api: AxiosInstance;

export interface ApiResponse<T = any> {
  data: T;
  status: number;
  message?: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  avatar?: string;
  firstName?: string;
  lastName?: string;
}

// Initialize API instance
export const initApi = (): AxiosInstance => {
  api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Request interceptor: Add auth token
  api.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      try {
        const token = await SecureStore.getItemAsync('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (error) {
        console.error('Error retrieving auth token:', error);
      }
      return config;
    },
    (error: AxiosError) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor: Handle 401 and refresh token
  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

      // If 401 and not already retried
      if (error.response?.status === 401 && !originalRequest._retry) {
        originalRequest._retry = true;

        try {
          const refreshToken = await SecureStore.getItemAsync('refresh_token');
          if (!refreshToken) {
            // No refresh token, logout
            await clearAuthTokens();
            throw new Error('No refresh token available');
          }

          // Try to refresh the token
          const response = await axios.post(`${API_BASE_URL}auth/token/refresh/`, {
            refresh: refreshToken,
          });

          const { access } = response.data;

          // Save new access token
          await SecureStore.setItemAsync('access_token', access);

          // Retry original request
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${access}`;
          }
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed, clear tokens and logout
          await clearAuthTokens();
          throw refreshError;
        }
      }

      return Promise.reject(error);
    }
  );

  return api;
};

// Get existing API instance or initialize
export const getApi = (): AxiosInstance => {
  if (!api) {
    return initApi();
  }
  return api;
};

// Auth token management
export const saveAuthTokens = async (tokens: AuthTokens): Promise<void> => {
  try {
    await Promise.all([
      SecureStore.setItemAsync('access_token', tokens.access),
      SecureStore.setItemAsync('refresh_token', tokens.refresh),
    ]);
  } catch (error) {
    console.error('Error saving auth tokens:', error);
    throw error;
  }
};

export const getAuthTokens = async (): Promise<AuthTokens | null> => {
  try {
    const [access, refresh] = await Promise.all([
      SecureStore.getItemAsync('access_token'),
      SecureStore.getItemAsync('refresh_token'),
    ]);

    if (access && refresh) {
      return { access, refresh };
    }
    return null;
  } catch (error) {
    console.error('Error retrieving auth tokens:', error);
    return null;
  }
};

export const clearAuthTokens = async (): Promise<void> => {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync('access_token'),
      SecureStore.deleteItemAsync('refresh_token'),
    ]);
  } catch (error) {
    console.error('Error clearing auth tokens:', error);
  }
};

// API helper methods
export const apiGet = async <T = any>(url: string): Promise<T> => {
  const instance = getApi();
  const response = await instance.get<T>(url);
  return response.data;
};

export const apiPost = async <T = any>(url: string, data?: any): Promise<T> => {
  const instance = getApi();
  const response = await instance.post<T>(url, data);
  return response.data;
};

export const apiPut = async <T = any>(url: string, data?: any): Promise<T> => {
  const instance = getApi();
  const response = await instance.put<T>(url, data);
  return response.data;
};

export const apiPatch = async <T = any>(url: string, data?: any): Promise<T> => {
  const instance = getApi();
  const response = await instance.patch<T>(url, data);
  return response.data;
};

export const apiDelete = async <T = any>(url: string): Promise<T> => {
  const instance = getApi();
  const response = await instance.delete<T>(url);
  return response.data;
};
