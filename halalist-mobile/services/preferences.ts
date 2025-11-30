/**
 * Preferences Service - API calls for user preferences
 */

import api from './api';
import { UserPreferences } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

export const preferencesService = {
  /**
   * Get user preferences
   */
  async getPreferences(): Promise<UserPreferences | null> {
    try {
      const response = await api.get<UserPreferences>(API_ENDPOINTS.PREFERENCES);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return null; // Preferences don't exist yet
      }
      throw error;
    }
  },

  /**
   * Create or update user preferences
   */
  async updatePreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    const response = await api.post<UserPreferences>(
      `${API_ENDPOINTS.PREFERENCES}update/`,
      preferences
    );
    return response.data;
  },
};

