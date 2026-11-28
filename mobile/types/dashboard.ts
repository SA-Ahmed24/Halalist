/**
 * Daily metrics for the dashboard
 */
export interface DailyMetric {
  date: string; // YYYY-MM-DD format
  views: number;
  direction_clicks: number;
  phone_clicks: number;
  website_clicks: number;
  likes: number;
  outing_bookings: number;
}

/**
 * Overview data for the main dashboard
 */
export interface DashboardOverview {
  total_views: number;
  direction_clicks: number;
  total_likes: number;
  outing_bookings: number;
  views_trend: number; // Percentage change
  clicks_trend: number; // Percentage change
  likes_trend: number; // Percentage change
  bookings_trend: number; // Percentage change
  daily_metrics: DailyMetric[]; // Last 30 days
}

/**
 * Individual dish popularity
 */
export interface DishPopularityItem {
  rank: number;
  name: string;
  order_count: number;
  total_revenue: number;
}

/**
 * Dish popularity data
 */
export interface DishPopularity {
  top_dishes: DishPopularityItem[];
}

/**
 * Cuisine preference distribution
 */
export interface CuisinePreference {
  cuisine: string;
  count: number;
  percentage: number;
}

/**
 * Visit frequency distribution
 */
export interface VisitFrequency {
  frequency_range: string;
  count: number;
  percentage: number;
}

/**
 * Price range preference distribution
 */
export interface PriceRangePreference {
  price_range: string;
  count: number;
  percentage: number;
}

/**
 * Customer demographics data
 */
export interface CustomerDemographics {
  cuisine_preferences: CuisinePreference[];
  visit_frequency: VisitFrequency[];
  price_preferences: PriceRangePreference[];
}

/**
 * Restaurant information for owner context
 */
export interface RestaurantInfo {
  id: string;
  name: string;
  cuisine_type?: string;
  halal_type?: string;
  price_range?: string;
  phone?: string;
  website?: string;
}

/**
 * User information from login
 */
export interface OwnerUser {
  id: string;
  email: string;
  username: string;
}

/**
 * Request body for owner login
 */
export interface OwnerLoginRequest {
  email: string;
  password: string;
}

/**
 * Response from owner login
 */
export interface OwnerLoginResponse {
  access: string;
  refresh: string;
  user: OwnerUser;
  restaurant: RestaurantInfo;
  subscription_tier: 'basic' | 'premium';
}
