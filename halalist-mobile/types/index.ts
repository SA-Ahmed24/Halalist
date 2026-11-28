/**
 * TypeScript Types for Halalist App
 * Comprehensive type definitions for all 5 phases of development:
 * Phase 1: User & Restaurant Management
 * Phase 2: Groups & Outings
 * Phase 3: Expenses & Bill Splitting
 * Phase 4: Analytics & Trends
 * Plus API Response wrappers and Auth types
 */

/* ============================================================================
   PHASE 1: USER & RESTAURANT MANAGEMENT
   ============================================================================ */

/**
 * User profile information
 */
export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  full_name?: string;
  profile_photo?: string;
  phone_number?: string;
  location?: string;
  bio?: string;
  is_restaurant_owner: boolean;
  created_at: string;
}

/**
 * User dining preferences and dietary restrictions
 */
export interface UserPreferences {
  id: number;
  user: number;
  favorite_cuisines: string[];
  price_preference: number | null;
  dining_occasions: string[];
  dietary_restrictions: string[];
  preferred_halal_types: string[];
}

/**
 * Restaurant information with halal certification details
 */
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
  owner?: number;
  subscription_tier?: 'basic' | 'premium' | null;
  created_at: string;
  updated_at: string;
  is_liked?: boolean;
  friends_who_liked?: User[];
}

/**
 * User's like on a restaurant
 */
export interface Like {
  id: number;
  user: number;
  restaurant: number;
  created_at: string;
}

/**
 * User friendship connection
 */
export interface Friendship {
  id: number;
  from_user: User | number;
  to_user: User | number;
  other_user?: User;
  status: 'pending' | 'accepted' | 'blocked';
  created_at: string;
  updated_at?: string;
}

/**
 * Restaurant recommendation based on user preferences and activity
 */
export interface Recommendation {
  restaurant: Restaurant;
  score: number;
  explanation: string;
}

/* ============================================================================
   PHASE 2: GROUPS & OUTINGS
   ============================================================================ */

/**
 * User group for organizing collective dining experiences
 */
export interface Group {
  id: number;
  name: string;
  description?: string;
  photo?: string;
  owner: User;
  members: GroupMembership[];
  created_at: string;
  updated_at: string;
}

/**
 * Membership record for a user in a group
 */
export interface GroupMembership {
  id: number;
  group: number;
  user: User;
  role: 'owner' | 'member';
  joined_at: string;
}

/**
 * Group outing to a specific restaurant
 */
export interface Outing {
  id: number;
  group: number;
  restaurant: Restaurant;
  title: string;
  description?: string;
  outing_date: string;
  photo?: string;
  status: 'planned' | 'active' | 'completed' | 'cancelled';
  created_by: User;
  attendees: OutingAttendee[];
  created_at: string;
  updated_at: string;
}

/**
 * User attending an outing
 */
export interface OutingAttendee {
  id: number;
  outing: number;
  user: User;
}

/* ============================================================================
   PHASE 3: EXPENSES & BILL SPLITTING
   ============================================================================ */

/**
 * Receipt uploaded for an outing with OCR extracted data
 */
export interface Receipt {
  id: number;
  outing: number;
  uploaded_by: User;
  image: string;
  raw_text: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  tip?: number;
  total: number;
  ocr_confidence: number;
  created_at: string;
}

/**
 * Individual item from a receipt
 */
export interface ReceiptItem {
  name: string;
  price: number;
  quantity: number;
}

/**
 * Bill split configuration for an outing
 */
export interface BillSplit {
  id: number;
  outing: number;
  receipt?: number;
  split_mode: 'equal' | 'by_item' | 'single_payer' | 'treat';
  payer: User;
  total_amount: number;
  items?: BillItem[];
  payments: Payment[];
  created_by: User;
  created_at: string;
}

/**
 * Individual item assigned to a user in a bill split
 */
export interface BillItem {
  id: number;
  bill_split: number;
  name: string;
  price: number;
  assigned_to: User;
}

/**
 * Payment record between two users for a bill split
 */
export interface Payment {
  id: number;
  bill_split: number;
  from_user: User;
  to_user: User;
  amount: number;
  is_settled: boolean;
  settled_at?: string;
  created_at: string;
}

/**
 * Outstanding balance between two users
 */
export interface Balance {
  user: User;
  amount: number;
  direction: 'owe' | 'owed';
}

/* ============================================================================
   PHASE 4: ANALYTICS & TRENDS
   ============================================================================ */

/**
 * Event tracking for restaurant analytics
 */
export interface RestaurantEvent {
  id: number;
  restaurant: number;
  event_type: string;
  user?: number;
  metadata?: Record<string, any>;
  created_at: string;
}

/**
 * Daily analytics metrics for a restaurant
 */
export interface DailyMetric {
  restaurant: number;
  date: string;
  views: number;
  direction_clicks: number;
  likes_gained: number;
  likes_lost: number;
  outings: number;
  unique_visitors: number;
}

/**
 * Performance insights for a specific dish at a restaurant
 */
export interface DishInsight {
  restaurant: number;
  dish_name: string;
  order_count: number;
  total_revenue: number;
  last_ordered: string;
  avg_group_size: number;
}

/**
 * Trending keyword or topic alert
 */
export interface TrendAlert {
  id: number;
  restaurant?: number;
  keyword: string;
  trend_type: 'rising' | 'falling' | 'stable' | 'mixed';
  mention_count: number;
  sentiment_score: number;
  source: string;
  captured_at: string;
}

/**
 * Comprehensive dashboard overview with analytics for a restaurant
 */
export interface DashboardOverview {
  restaurant_id: number;
  restaurant_name: string;
  total_views: number;
  total_clicks: number;
  total_likes: number;
  total_outings: number;
  view_change_pct: number;
  click_change_pct: number;
  top_dishes: DishInsight[];
  recent_trends: TrendAlert[];
}

/* ============================================================================
   API RESPONSE WRAPPERS
   ============================================================================ */

/**
 * Generic API response wrapper with pagination support
 */
export interface ApiResponse<T> {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results: T;
}

/**
 * Paginated API response wrapper
 */
export interface PaginatedResponse<T> {
  count: number;
  next?: string | null;
  previous?: string | null;
  results: T[];
}

/**
 * Error response from API
 */
export interface ApiError {
  detail?: string;
  message?: string;
  [key: string]: any;
}

/* ============================================================================
   AUTHENTICATION & REQUEST TYPES
   ============================================================================ */

/**
 * User signup request data
 */
export interface SignupData {
  email: string;
  password: string;
  password_confirm: string;
  first_name: string;
  last_name: string;
}

/**
 * User login request data
 */
export interface LoginData {
  email: string;
  password: string;
}

/**
 * Authentication response with tokens and user info
 */
export interface AuthResponse {
  access: string;
  refresh: string;
  user: User;
}

/**
 * Quick pick recommendation request parameters
 */
export interface QuickPickRequest {
  cuisine_types?: string[];
  occasion?: string;
  price_range?: number;
  latitude?: number;
  longitude?: number;
}

