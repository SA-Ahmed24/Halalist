import { Restaurant } from './restaurant';

export interface TasteCard {
  id: string;
  user_id: string;
  restaurant_id: string;
  restaurant?: Restaurant;
  verdict: string; // e.g., "Life-changing biryani"
  rating: number; // 1-5
  would_go_back: boolean;
  body?: string; // longer review
  dish_photo?: string; // URL
  like_count: number;
  is_liked: boolean;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    username: string;
    avatar?: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface TasteCardCreatePayload {
  restaurant_id: string;
  verdict: string;
  rating: number;
  would_go_back: boolean;
  body?: string;
  dish_photo?: string; // URL or base64 data URI
}

export interface TasteCardListResponse {
  results: TasteCard[];
  count: number;
  next?: string;
  previous?: string;
}

export interface Craving {
  id: string;
  user_id: string;
  text: string;
  cuisine_type?: string;
  is_active: boolean;
  created_at: string;
  expires_at: string;
  user?: {
    id: string;
    username: string;
    avatar?: string;
  };
}

export interface CravingCreatePayload {
  text: string;
  cuisine_type?: string;
}

export interface CravingSuggestion {
  id: string;
  craving_id: string;
  restaurant_id: string;
  suggested_by_id: string;
  note?: string;
  created_at: string;
  restaurant?: Restaurant;
  suggested_by?: {
    id: string;
    username: string;
    avatar?: string;
  };
}

export interface CravingSuggestPayload {
  restaurant_id: string;
  note?: string;
}

export interface Friend {
  id: string;
  username: string;
  avatar?: string;
  firstName?: string;
  lastName?: string;
  taste_score?: number;
  compatibility?: number; // 0-100 taste compatibility percentage
  is_blocked?: boolean;
}

export interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  sender?: {
    id: string;
    username: string;
    avatar?: string;
  };
}

export interface FriendRequestPayload {
  receiver_id: string;
}

export interface FriendRequestResponsePayload {
  request_id: string;
  action: 'accept' | 'decline';
}

export interface FlavorTrail {
  user_id: string;
  total_restaurants: number;
  total_taste_cards: number;
  total_cravings: number;
  cuisines_tried: string[];
  neighborhoods_explored: string[];
  would_go_back_percentage: number;
  taste_score: number;
  most_visited_cuisine: string;
  created_at: string;
}

export interface TasteCompatibility {
  user_id: string;
  compatibility_score: number; // 0-100
  common_cuisines: string[];
  common_restaurants: number;
  shared_taste_cards: number;
}

export interface FriendsListResponse {
  results: Friend[];
  count: number;
  next?: string;
  previous?: string;
}

export interface FriendRequestsResponse {
  results: FriendRequest[];
  count: number;
}

export interface UserSearchResponse {
  results: Friend[];
  count: number;
}
