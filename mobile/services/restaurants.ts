import {
  apiGet,
  apiPost,
  apiDelete,
  apiPatch,
} from './api';
import {
  Restaurant,
  RestaurantFilters,
  RestaurantListResponse,
  RestaurantLike,
} from '../types/restaurant';

const RESTAURANTS_ENDPOINT = 'restaurants/';
const RESTAURANT_LIKE_ENDPOINT = 'restaurants/likes/';

/**
 * Get paginated list of restaurants with optional filters
 */
export const getRestaurants = async (
  filters?: RestaurantFilters
): Promise<RestaurantListResponse> => {
  const params = new URLSearchParams();

  if (filters?.cuisine_type) {
    params.append('cuisine_type', filters.cuisine_type);
  }
  if (filters?.halal_type) {
    params.append('halal_type', filters.halal_type);
  }
  if (filters?.price_range) {
    params.append('price_range', filters.price_range);
  }
  if (filters?.neighborhood) {
    params.append('neighborhood', filters.neighborhood);
  }
  if (filters?.ordering) {
    params.append('ordering', filters.ordering);
  }
  if (filters?.page) {
    params.append('page', filters.page.toString());
  }
  if (filters?.limit) {
    params.append('limit', filters.limit.toString());
  }

  const url = params.toString() ? `${RESTAURANTS_ENDPOINT}?${params}` : RESTAURANTS_ENDPOINT;
  return apiGet<RestaurantListResponse>(url);
};

/**
 * Get detailed information about a specific restaurant
 */
export const getRestaurantById = async (id: string): Promise<Restaurant> => {
  return apiGet<Restaurant>(`${RESTAURANTS_ENDPOINT}${id}/`);
};

/**
 * Search restaurants by text query
 */
export const searchRestaurants = async (
  query: string,
  filters?: Omit<RestaurantFilters, 'search'>
): Promise<RestaurantListResponse> => {
  const params = new URLSearchParams();
  params.append('search', query);

  if (filters?.cuisine_type) {
    params.append('cuisine_type', filters.cuisine_type);
  }
  if (filters?.halal_type) {
    params.append('halal_type', filters.halal_type);
  }
  if (filters?.price_range) {
    params.append('price_range', filters.price_range);
  }
  if (filters?.neighborhood) {
    params.append('neighborhood', filters.neighborhood);
  }
  if (filters?.ordering) {
    params.append('ordering', filters.ordering);
  }
  if (filters?.page) {
    params.append('page', filters.page.toString());
  }
  if (filters?.limit) {
    params.append('limit', filters.limit.toString());
  }

  const url = `${RESTAURANTS_ENDPOINT}?${params}`;
  return apiGet<RestaurantListResponse>(url);
};

/**
 * Get nearby restaurants based on latitude and longitude
 */
export const getNearbyRestaurants = async (
  latitude: number,
  longitude: number,
  radiusKm: number = 5,
  filters?: Omit<RestaurantFilters, 'latitude' | 'longitude'>
): Promise<RestaurantListResponse> => {
  const params = new URLSearchParams();
  params.append('latitude', latitude.toString());
  params.append('longitude', longitude.toString());
  params.append('radius_km', radiusKm.toString());

  if (filters?.cuisine_type) {
    params.append('cuisine_type', filters.cuisine_type);
  }
  if (filters?.halal_type) {
    params.append('halal_type', filters.halal_type);
  }
  if (filters?.price_range) {
    params.append('price_range', filters.price_range);
  }
  if (filters?.neighborhood) {
    params.append('neighborhood', filters.neighborhood);
  }
  if (filters?.ordering) {
    params.append('ordering', filters.ordering);
  }
  if (filters?.page) {
    params.append('page', filters.page.toString());
  }
  if (filters?.limit) {
    params.append('limit', filters.limit.toString());
  }

  const url = `${RESTAURANTS_ENDPOINT}?${params}`;
  return apiGet<RestaurantListResponse>(url);
};

/**
 * Toggle like status for a restaurant (like or unlike)
 */
export const toggleLike = async (restaurantId: string): Promise<RestaurantLike> => {
  return apiPost<RestaurantLike>(RESTAURANT_LIKE_ENDPOINT, {
    restaurant_id: restaurantId,
  });
};

/**
 * Unlike a restaurant
 */
export const unlikeRestaurant = async (restaurantId: string): Promise<void> => {
  return apiDelete<void>(`${RESTAURANT_LIKE_ENDPOINT}${restaurantId}/`);
};

/**
 * Get user's liked restaurants
 */
export const getLikedRestaurants = async (
  page?: number,
  limit?: number
): Promise<RestaurantListResponse> => {
  const params = new URLSearchParams();
  if (page) params.append('page', page.toString());
  if (limit) params.append('limit', limit.toString());

  const url = params.toString()
    ? `${RESTAURANT_LIKE_ENDPOINT}?${params}`
    : RESTAURANT_LIKE_ENDPOINT;
  return apiGet<RestaurantListResponse>(url);
};
