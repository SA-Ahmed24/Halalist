/**
 * Restaurant Service - API calls for restaurants
 */

import api from './api';
import { Restaurant, ApiResponse } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

export interface RestaurantFilters {
  cuisine?: string;
  halal_type?: string;
  price_range?: number;
  search?: string;
}

export const restaurantService = {
  /**
   * Get all restaurants with optional filters
   */
  async getRestaurants(filters?: RestaurantFilters): Promise<Restaurant[]> {
    const params = new URLSearchParams();
    if (filters?.cuisine) params.append('cuisine', filters.cuisine);
    if (filters?.halal_type) params.append('halal_type', filters.halal_type);
    if (filters?.price_range) params.append('price_range', filters.price_range.toString());
    if (filters?.search) params.append('search', filters.search);

    const queryString = params.toString();
    const url = queryString 
      ? `${API_ENDPOINTS.RESTAURANTS}?${queryString}`
      : API_ENDPOINTS.RESTAURANTS;

    const response = await api.get<Restaurant[]>(url);
    // Handle paginated response or direct array
    if (Array.isArray(response.data)) {
      return response.data;
    } else if (response.data?.results && Array.isArray(response.data.results)) {
      return response.data.results;
    } else {
      console.error('Unexpected API response format:', response.data);
      return [];
    }
  },

  /**
   * Get a single restaurant by ID
   */
  async getRestaurant(id: number): Promise<Restaurant> {
    const response = await api.get<Restaurant>(`${API_ENDPOINTS.RESTAURANTS}${id}/`);
    return response.data;
  },

  /**
   * Toggle like for a restaurant
   */
  async toggleLike(restaurantId: number): Promise<{ is_liked: boolean; like_count: number }> {
    const response = await api.post(`${API_ENDPOINTS.RESTAURANTS}${restaurantId}/like/`);
    return response.data;
  },
};

