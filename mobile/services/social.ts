import {
  apiGet,
  apiPost,
  apiDelete,
} from './api';
import {
  TasteCard,
  TasteCardCreatePayload,
  TasteCardListResponse,
  Craving,
  CravingCreatePayload,
  CravingSuggestion,
  CravingSuggestPayload,
  Friend,
  FriendRequest,
  FriendRequestPayload,
  FriendRequestResponsePayload,
  FlavorTrail,
  TasteCompatibility,
  FriendsListResponse,
  FriendRequestsResponse,
  UserSearchResponse,
} from '../types/social';

const SOCIAL_BASE = 'social';

// ==================== Taste Cards ====================

export const fetchTasteCardFeed = async (page: number = 1, limit: number = 10): Promise<TasteCardListResponse> => {
  return apiGet(`${SOCIAL_BASE}/taste-cards/?page=${page}&limit=${limit}`);
};

export const createTasteCard = async (payload: TasteCardCreatePayload): Promise<TasteCard> => {
  return apiPost(`${SOCIAL_BASE}/taste-cards/`, payload);
};

export const toggleTasteCardLike = async (tasteCardId: string): Promise<{ liked: boolean; like_count: number }> => {
  return apiPost(`${SOCIAL_BASE}/taste-cards/${tasteCardId}/like/`);
};

export const fetchMyTasteCards = async (page: number = 1, limit: number = 10): Promise<TasteCardListResponse> => {
  return apiGet(`${SOCIAL_BASE}/taste-cards/mine/?page=${page}&limit=${limit}`);
};

// ==================== Cravings ====================

export const fetchActiveCravings = async (): Promise<Craving[]> => {
  return apiGet(`${SOCIAL_BASE}/cravings/`);
};

export const createCraving = async (payload: CravingCreatePayload): Promise<Craving> => {
  return apiPost(`${SOCIAL_BASE}/cravings/`, payload);
};

export const suggestRestaurantForCraving = async (
  cravingId: string,
  payload: CravingSuggestPayload
): Promise<CravingSuggestion> => {
  return apiPost(`${SOCIAL_BASE}/cravings/${cravingId}/suggest/`, payload);
};

export const fetchMyCravings = async (): Promise<Craving[]> => {
  return apiGet(`${SOCIAL_BASE}/cravings/mine/`);
};

// ==================== Friends ====================

export const fetchFriendsList = async (page: number = 1, limit: number = 20): Promise<FriendsListResponse> => {
  return apiGet(`${SOCIAL_BASE}/friends/?page=${page}&limit=${limit}`);
};

export const sendFriendRequest = async (payload: FriendRequestPayload): Promise<FriendRequest> => {
  return apiPost(`${SOCIAL_BASE}/friends/`, payload);
};

export const respondToFriendRequest = async (payload: FriendRequestResponsePayload): Promise<FriendRequest> => {
  return apiPost(`${SOCIAL_BASE}/friends/respond/`, payload);
};

export const fetchPendingFriendRequests = async (): Promise<FriendRequestsResponse> => {
  return apiGet(`${SOCIAL_BASE}/friends/pending/`);
};

export const removeFriend = async (userId: string): Promise<{ success: boolean }> => {
  return apiDelete(`${SOCIAL_BASE}/friends/remove/${userId}/`);
};

export const searchUsers = async (query: string, limit: number = 10): Promise<UserSearchResponse> => {
  return apiGet(`${SOCIAL_BASE}/friends/search/?q=${encodeURIComponent(query)}&limit=${limit}`);
};

// ==================== Flavor Trail ====================

export const fetchFlavorTrail = async (userId: string): Promise<FlavorTrail> => {
  return apiGet(`${SOCIAL_BASE}/flavor-trail/${userId}/`);
};

export const fetchTasteCompatibility = async (userId: string): Promise<TasteCompatibility> => {
  return apiGet(`${SOCIAL_BASE}/compatibility/${userId}/`);
};
