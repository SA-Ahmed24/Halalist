/**
 * TypeScript Types for Halalist App
 */

// User Types
export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  profile_photo?: string;
  phone_number?: string;
  location?: string;
  created_at: string;
}

export interface UserPreferences {
  id: number;
  user: number;
  favorite_cuisines: string[];
  price_preference: number | null;
  dining_occasions: string[];
  dietary_restrictions: string[];
  preferred_halal_types: string[];
}

// Restaurant Types
export interface Restaurant {
  id: number;
  name: string;
  description: string;
  address: string;
  city: string;
  province: string;
  postal_code: string;
  latitude: number;
  longitude: number;
  phone_number?: string;
  website_url?: string;
  cuisine_types: string[];
  price_range: number;
  halal_type: 'hand_slaughter' | 'machine_slaughter' | 'halal_certified' | 'muslim_owned';
  average_rating: number;
  review_count: number;
  tags: string[];
  photos: string[];
  popular_dishes: Array<{
    name: string;
    price: string;
  }>;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
  is_liked?: boolean; // Added by frontend
  friends_who_liked?: User[]; // List of friends who liked (with profile_photo, full_name)
}

// Like Types
export interface Like {
  id: number;
  user: number;
  restaurant: number;
  created_at: string;
}

// Friendship Types
export interface Friendship {
  id: number;
  from_user: User | number;
  to_user: User | number;
  other_user?: User; // Provided by serializer - the other user (not current user)
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
  updated_at?: string;
}

// Recommendation Types
export interface Recommendation {
  restaurant: Restaurant;
  score: number;
  explanation: string;
}

export interface QuickPickRequest {
  cuisine_types?: string[];
  occasion?: string;
  price_range?: number;
  latitude?: number;
  longitude?: number;
}

// Auth Types
export interface SignupData {
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

// API Response Types
export interface ApiResponse<T> {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: T;
}

export interface ApiError {
  detail?: string;
  message?: string;
  [key: string]: any;
}

