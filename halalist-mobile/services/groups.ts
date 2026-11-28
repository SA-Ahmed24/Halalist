/**
 * Groups Service - API calls for groups and outings
 */

import api from './api';
import { Group, Outing } from '../types';
import { API_ENDPOINTS } from '../utils/constants';

/**
 * Create/Update Group Request Data
 */
export interface CreateGroupData {
  name: string;
  description?: string;
  member_ids?: number[];
}

/**
 * Outing Creation Request Data
 */
export interface CreateOutingData {
  group_id: number;
  restaurant_id: number;
  title: string;
  outing_date: string;
  description?: string;
}

/**
 * Outing Update Request Data
 */
export interface UpdateOutingData {
  title?: string;
  description?: string;
  outing_date?: string;
  status?: 'planned' | 'active' | 'completed' | 'cancelled';
}

export const groupsService = {
  /**
   * Get all groups for the current user
   */
  async getGroups(): Promise<Group[]> {
    const response = await api.get(API_ENDPOINTS.GROUPS);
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
   * Create a new group
   */
  async createGroup(data: CreateGroupData): Promise<Group> {
    const response = await api.post<Group>(API_ENDPOINTS.GROUPS, data);
    return response.data;
  },

  /**
   * Get a single group by ID
   */
  async getGroup(id: number): Promise<Group> {
    const response = await api.get<Group>(API_ENDPOINTS.GROUP_DETAIL(id));
    return response.data;
  },

  /**
   * Update a group
   */
  async updateGroup(id: number, data: Partial<CreateGroupData>): Promise<Group> {
    const response = await api.put<Group>(API_ENDPOINTS.GROUP_DETAIL(id), data);
    return response.data;
  },

  /**
   * Delete a group
   */
  async deleteGroup(id: number): Promise<void> {
    await api.delete(API_ENDPOINTS.GROUP_DETAIL(id));
  },

  /**
   * Add members to a group
   */
  async addMembers(groupId: number, userIds: number[]): Promise<Group> {
    const response = await api.post<Group>(
      API_ENDPOINTS.GROUP_MEMBERS(groupId),
      { user_ids: userIds }
    );
    return response.data;
  },

  /**
   * Remove a member from a group
   */
  async removeMember(groupId: number, userId: number): Promise<void> {
    await api.delete(`${API_ENDPOINTS.GROUP_MEMBERS(groupId)}${userId}/`);
  },

  /**
   * Get outings for a specific group
   */
  async getGroupOutings(groupId: number): Promise<Outing[]> {
    const response = await api.get(API_ENDPOINTS.GROUP_OUTINGS(groupId));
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
   * Create an outing
   */
  async createOuting(data: CreateOutingData): Promise<Outing> {
    const response = await api.post<Outing>(API_ENDPOINTS.OUTINGS, data);
    return response.data;
  },

  /**
   * Get a single outing by ID
   */
  async getOuting(id: number): Promise<Outing> {
    const response = await api.get<Outing>(API_ENDPOINTS.OUTING_DETAIL(id));
    return response.data;
  },

  /**
   * Update an outing
   */
  async updateOuting(id: number, data: UpdateOutingData): Promise<Outing> {
    const response = await api.put<Outing>(API_ENDPOINTS.OUTING_DETAIL(id), data);
    return response.data;
  },

  /**
   * Upload photo for an outing
   */
  async uploadOutingPhoto(id: number, imageUri: string): Promise<Outing> {
    const formData = new FormData();
    formData.append('photo', {
      uri: imageUri,
      type: 'image/jpeg',
      name: `outing-${id}.jpg`,
    } as any);

    const response = await api.post<Outing>(
      API_ENDPOINTS.OUTING_PHOTO(id),
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },

  /**
   * Mark an outing as complete
   */
  async completeOuting(id: number): Promise<Outing> {
    const response = await api.post<Outing>(API_ENDPOINTS.OUTING_COMPLETE(id));
    return response.data;
  },

  /**
   * Get outing history
   */
  async getOutingHistory(): Promise<Outing[]> {
    const response = await api.get(API_ENDPOINTS.OUTING_HISTORY);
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
};
