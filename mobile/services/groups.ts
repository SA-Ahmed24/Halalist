import { apiGet, apiPost, apiPatch } from './api';
import {
  Group,
  GroupCreatePayload,
  AddMemberPayload,
  Outing,
  OutingCreatePayload,
  OutingUpdatePayload,
  OutingRSVPPayload,
  OutingVerdictPayload,
  GroupsListResponse,
  OutingsListResponse,
} from '../types/groups';

const BASE_URL = 'groups/';

// Groups endpoints
export const groupsService = {
  // List all groups for current user
  async listGroups(): Promise<GroupsListResponse> {
    return apiGet(BASE_URL);
  },

  // Create a new group
  async createGroup(payload: GroupCreatePayload): Promise<Group> {
    return apiPost(BASE_URL, payload);
  },

  // Get group detail
  async getGroup(groupId: string): Promise<Group> {
    return apiGet(`${BASE_URL}${groupId}/`);
  },

  // Add member to group
  async addMember(groupId: string, payload: AddMemberPayload): Promise<void> {
    return apiPost(`${BASE_URL}${groupId}/add_member/`, payload);
  },

  // Remove member from group
  async removeMember(groupId: string, userId: string): Promise<void> {
    return apiPost(`${BASE_URL}${groupId}/remove_member/`, { user_id: userId });
  },

  // List outings for a group
  async listOutings(groupId: string): Promise<OutingsListResponse> {
    return apiGet(`${BASE_URL}${groupId}/outings/`);
  },

  // Create an outing (need groupId to build the URL)
  async createOuting(groupId: string, payload: OutingCreatePayload): Promise<Outing> {
    return apiPost(`${BASE_URL}${groupId}/outings/`, payload);
  },

  // Get outing detail
  async getOuting(groupId: string, outingId: string): Promise<Outing> {
    return apiGet(`${BASE_URL}${groupId}/outings/${outingId}/`);
  },

  // Update outing
  async updateOuting(groupId: string, outingId: string, payload: OutingUpdatePayload): Promise<Outing> {
    return apiPatch(`${BASE_URL}${groupId}/outings/${outingId}/`, payload);
  },

  // RSVP to an outing
  async rsvpOuting(groupId: string, outingId: string, payload: OutingRSVPPayload): Promise<void> {
    return apiPost(`${BASE_URL}${groupId}/outings/${outingId}/rsvp/`, payload);
  },

  // Submit verdict for an outing
  async submitVerdict(groupId: string, outingId: string, payload: OutingVerdictPayload): Promise<void> {
    return apiPost(`${BASE_URL}${groupId}/outings/${outingId}/verdict/`, payload);
  },

  // Get group moments (completed outings)
  async getGroupMoments(groupId: string, outingId: string): Promise<any> {
    return apiGet(`${BASE_URL}${groupId}/outings/${outingId}/moments/`);
  },
};
