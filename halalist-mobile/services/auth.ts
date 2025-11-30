/**
 * Authentication Service
 * Handles signup, login, logout, and token management
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import api from './api';
import { API_ENDPOINTS } from '../utils/constants';
import { SignupData, LoginData, AuthResponse, User } from '../types';

const TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user';

export const authService = {
  /**
   * Sign up a new user
   */
  async signup(data: SignupData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>(API_ENDPOINTS.SIGNUP, data);
    await this.storeTokens(response.data);
    return response.data;
  },

  /**
   * Log in an existing user
   */
  async login(data: LoginData): Promise<AuthResponse> {
    const response = await api.post<AuthResponse>(API_ENDPOINTS.LOGIN, data);
    await this.storeTokens(response.data);
    return response.data;
  },

  /**
   * Log out current user
   */
  async logout(): Promise<void> {
    await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY]);
  },

  /**
   * Get stored access token
   */
  async getToken(): Promise<string | null> {
    return await AsyncStorage.getItem(TOKEN_KEY);
  },

  /**
   * Get stored refresh token
   */
  async getRefreshToken(): Promise<string | null> {
    return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
  },

  /**
   * Get stored user data
   */
  async getUser(): Promise<User | null> {
    const userStr = await AsyncStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  },

  /**
   * Check if user is authenticated
   */
  async isAuthenticated(): Promise<boolean> {
    const token = await this.getToken();
    return token !== null;
  },

  /**
   * Store tokens and user data
   */
  async storeTokens(data: AuthResponse): Promise<void> {
    await AsyncStorage.setItem(TOKEN_KEY, data.access);
    await AsyncStorage.setItem(REFRESH_TOKEN_KEY, data.refresh);
    if (data.user) {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(data.user));
    }
  },
};

