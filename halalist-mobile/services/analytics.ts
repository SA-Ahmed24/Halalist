/**
 * Analytics Service - API calls for restaurant analytics
 */

import api from './api';
import { DailyMetric, DishInsight, TrendAlert, DashboardOverview, RestaurantEvent } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

/**
 * Event logging request data
 */
export interface LogEventData {
  event_type: string;
  metadata?: Record<string, any>;
}

export const analyticsService = {
  /**
   * Get dashboard overview for all restaurants owned by the user
   */
  async getDashboard(): Promise<DashboardOverview[]> {
    const response = await api.get(API_ENDPOINTS.ANALYTICS_DASHBOARD);
    const data: any = response.data;
    // Handle paginated response or direct array
    if (Array.isArray(data)) {
      return data;
    } else if (data?.results && Array.isArray(data.results)) {
      return data.results;
    } else {
      console.error('Unexpected API response format:', data);
      return [];
    }
  },

  /**
   * Get dashboard overview for a specific restaurant
   */
  async getRestaurantOverview(restaurantId: number): Promise<DashboardOverview> {
    const response = await api.get<DashboardOverview>(
      API_ENDPOINTS.ANALYTICS_RESTAURANT_OVERVIEW(restaurantId)
    );
    return response.data;
  },

  /**
   * Get daily metrics for a restaurant within a date range
   */
  async getMetrics(
    restaurantId: number,
    from: string,
    to: string
  ): Promise<DailyMetric[]> {
    const response = await api.get(
      API_ENDPOINTS.ANALYTICS_METRICS(restaurantId),
      {
        params: { from, to },
      }
    );
    const data: any = response.data;
    // Handle paginated response or direct array
    if (Array.isArray(data)) {
      return data;
    } else if (data?.results && Array.isArray(data.results)) {
      return data.results;
    } else {
      console.error('Unexpected API response format:', data);
      return [];
    }
  },

  /**
   * Get dish insights (popularity ranking) for a restaurant
   */
  async getDishes(restaurantId: number): Promise<DishInsight[]> {
    const response = await api.get(
      API_ENDPOINTS.ANALYTICS_DISHES(restaurantId)
    );
    const data: any = response.data;
    // Handle paginated response or direct array
    if (Array.isArray(data)) {
      return data;
    } else if (data?.results && Array.isArray(data.results)) {
      return data.results;
    } else {
      console.error('Unexpected API response format:', data);
      return [];
    }
  },

  /**
   * Get visitor demographics for a restaurant
   */
  async getDemographics(restaurantId: number): Promise<any> {
    const response = await api.get(
      API_ENDPOINTS.ANALYTICS_DEMOGRAPHICS(restaurantId)
    );
    return response.data;
  },

  /**
   * Get trend alerts for a restaurant
   */
  async getTrends(restaurantId: number): Promise<TrendAlert[]> {
    const response = await api.get(
      API_ENDPOINTS.ANALYTICS_TRENDS(restaurantId)
    );
    const data: any = response.data;
    // Handle paginated response or direct array
    if (Array.isArray(data)) {
      return data;
    } else if (data?.results && Array.isArray(data.results)) {
      return data.results;
    } else {
      console.error('Unexpected API response format:', data);
      return [];
    }
  },

  /**
   * Log an analytics event for a restaurant
   */
  async logEvent(restaurantId: number, data: LogEventData): Promise<RestaurantEvent> {
    const response = await api.post<RestaurantEvent>(
      API_ENDPOINTS.ANALYTICS_EVENTS(restaurantId),
      data
    );
    return response.data;
  },
};
