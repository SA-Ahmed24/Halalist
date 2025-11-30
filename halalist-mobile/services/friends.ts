/**
 * Friends Service - API calls for social features
 */

import api from './api';
import { User, Restaurant, Friendship } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

export interface FriendSearchResponse {
  results: User[];
  query?: string;
  total_found?: number;
  excluded_count?: number;
  returned_count?: number;
}

export interface FriendLikedRestaurantsResponse {
  friend: User;
  liked_restaurants: Restaurant[];
  total_likes: number;
}

export const friendsService = {
  /**
   * Get list of accepted friends
   */
  async getFriends(): Promise<Friendship[]> {
    const response = await api.get<Friendship[]>(API_ENDPOINTS.FRIENDS);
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
   * Search for users to add as friends
   */
  async searchFriends(query: string): Promise<FriendSearchResponse> {
    const response = await api.post<FriendSearchResponse>(API_ENDPOINTS.FRIENDS_SEARCH, {
      query,
    });
    // Return full response (includes results and debug info)
    return response.data;
  },

  /**
   * Send friend request
   */
  async sendFriendRequest(email?: string, userId?: number): Promise<Friendship> {
    const data: any = {};
    if (email) data.email = email;
    if (userId) data.user_id = userId;
    
    const response = await api.post<Friendship>(API_ENDPOINTS.FRIENDS_REQUEST, data);
    return response.data;
  },

  /**
   * Accept friend request
   */
  async acceptFriendRequest(friendshipId: number): Promise<Friendship> {
    const response = await api.post<Friendship>(
      API_ENDPOINTS.FRIENDS_ACCEPT(friendshipId)
    );
    return response.data;
  },

  /**
   * Get pending friend requests
   */
  async getPendingRequests(): Promise<Friendship[]> {
    const response = await api.get<Friendship[]>(`${API_ENDPOINTS.FRIENDS}pending/`);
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
   * Get restaurants liked by a friend
   */
  async getFriendLikedRestaurants(friendId: number): Promise<FriendLikedRestaurantsResponse> {
    const response = await api.get<FriendLikedRestaurantsResponse>(
      API_ENDPOINTS.FRIEND_LIKED_RESTAURANTS(friendId)
    );
    return response.data;
  },
};

