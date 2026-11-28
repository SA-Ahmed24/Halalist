/**
 * Recommendations Service - AI recommendations with group support
 * Handles individual quick picks and group-based recommendations
 */

import api from './api';
import { Restaurant, QuickPickRequest } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

/**
 * Group Consensus Data
 */
export interface GroupConsensus {
  members_who_liked: number;
  total_members: number;
}

/**
 * Recommendation Item with optional group data
 */
export interface RecommendationItem {
  restaurant: Restaurant;
  score: number;
  explanation: string;
  group_consensus?: GroupConsensus;
  is_trending?: boolean;
}

/**
 * Quick Pick Response
 */
export interface QuickPickResponse {
  results: RecommendationItem[];
  preferences_used: {
    cuisine_types: string[];
    occasion: string;
    price_range?: number;
  };
}

/**
 * Group Pick Parameters
 */
export interface GroupPickParams extends QuickPickRequest {
  group_id: number;
}

/**
 * Group Pick Response
 */
export interface GroupPickResponse extends QuickPickResponse {
  group_info: {
    group_id: number;
    group_name: string;
    total_members: number;
  };
}

export const recommendationService = {
  /**
   * Get individual Quick Pick recommendations
   * Based on current user's preferences
   */
  async quickPick(preferences: QuickPickRequest): Promise<QuickPickResponse> {
    try {
      const response = await api.post<QuickPickResponse>(
        API_ENDPOINTS.QUICK_PICK,
        preferences
      );
      return response.data;
    } catch (error) {
      console.error('Error getting quick pick recommendations:', error);
      throw error;
    }
  },

  /**
   * Get group recommendations
   * Takes group_id and preferences, returns restaurants with group consensus data
   */
  async getGroupPick(params: GroupPickParams): Promise<GroupPickResponse> {
    try {
      const response = await api.post<GroupPickResponse>(
        '/recommendations/group-pick/',
        params
      );
      return response.data;
    } catch (error) {
      console.error('Error getting group pick recommendations:', error);
      throw error;
    }
  },

  /**
   * Get personalized recommendations with full details
   * More comprehensive than quick pick
   */
  async getPersonalizedRecommendations(
    preferences: QuickPickRequest
  ): Promise<QuickPickResponse> {
    try {
      const response = await api.post<QuickPickResponse>(
        API_ENDPOINTS.PERSONALIZED,
        preferences
      );
      return response.data;
    } catch (error) {
      console.error('Error getting personalized recommendations:', error);
      throw error;
    }
  },
};

