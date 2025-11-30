/**
 * Recommendations Service - API calls for AI recommendations
 */

import api from './api';
import { Restaurant, QuickPickRequest } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

export interface QuickPickResponse {
  results: Array<{
    restaurant: Restaurant;
    score: number;
    explanation: string;
  }>;
  preferences_used: {
    cuisine_types: string[];
    occasion: string;
    price_range?: number;
  };
}

export const recommendationService = {
  /**
   * Get Quick Pick recommendations
   */
  async quickPick(preferences: QuickPickRequest): Promise<QuickPickResponse> {
    const response = await api.post<QuickPickResponse>(
      API_ENDPOINTS.QUICK_PICK,
      preferences
    );
    return response.data;
  },
};

