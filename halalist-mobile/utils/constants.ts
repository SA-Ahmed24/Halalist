/**
 * App Constants
 */

// API Configuration
// For mobile device testing, use your computer's IP address
// For simulator/emulator, use localhost
// Update YOUR_IP_ADDRESS with your computer's IP (found via: ifconfig | grep "inet " | grep -v 127.0.0.1)
// NOTE: IP address may change when you reconnect to WiFi - update this if connection fails
const YOUR_IP_ADDRESS = '172.20.10.3'; // Your computer's IP address (update if it changes)

export const API_BASE_URL = __DEV__ 
  ? `http://${YOUR_IP_ADDRESS}:8000/api`  // Development - using IP for mobile device access
  : 'https://api.halalist.com/api'; // Production (update when deployed)

// For simulator testing, you can temporarily use:
// export const API_BASE_URL = __DEV__ ? 'http://localhost:8000/api' : 'https://api.halalist.com/api';

// API Endpoints
export const API_ENDPOINTS = {
  // Auth
  SIGNUP: '/auth/signup/',
  LOGIN: '/auth/login/',
  REFRESH: '/auth/refresh/',
  LOGOUT: '/auth/logout/',
  
  // Users
  USER_ME: '/users/me/',
  USER_PREFERENCES: '/users/preferences/',
  
  // Restaurants
  RESTAURANTS: '/restaurants/',
  RESTAURANT_DETAIL: (id: number) => `/restaurants/${id}/`,
  RESTAURANT_LIKE: (id: number) => `/restaurants/${id}/like/`,
  
  // Recommendations
  QUICK_PICK: '/recommendations/quick-pick/',
  PERSONALIZED: '/recommendations/personalized/',
  
  // Friends
  FRIENDS: '/friends/',
  FRIENDS_SEARCH: '/friends/search/',
  FRIENDS_REQUEST: '/friends/request/',
  FRIENDS_ACCEPT: (id: number) => `/friends/accept/${id}/`,
  FRIEND_LIKED_RESTAURANTS: (id: number) => `/friends/${id}/liked-restaurants/`,
  
  // Preferences
  PREFERENCES: '/preferences/',
};

// App Constants
export const APP_NAME = 'Halalist';
export const APP_TAGLINE = 'Stop scrolling, start eating.';

// Halal Types
export const HALAL_TYPES = {
  HAND_SLAUGHTER: 'hand_slaughter',
  MACHINE_SLAUGHTER: 'machine_slaughter',
  HALAL_CERTIFIED: 'halal_certified',
  MUSLIM_OWNED: 'muslim_owned',
} as const;

export const HALAL_TYPE_LABELS = {
  [HALAL_TYPES.HAND_SLAUGHTER]: 'Hand Slaughter',
  [HALAL_TYPES.MACHINE_SLAUGHTER]: 'Machine Slaughter',
  [HALAL_TYPES.HALAL_CERTIFIED]: 'Halal Certified',
  [HALAL_TYPES.MUSLIM_OWNED]: 'Muslim Owned',
};

// Price Ranges
export const PRICE_RANGES = {
  $: 1,
  $$: 2,
  $$$: 3,
  $$$$: 4,
} as const;

// Cuisine Types (common ones)
export const CUISINE_TYPES = [
  'Middle Eastern',
  'Pakistani',
  'Indian',
  'Turkish',
  'Mediterranean',
  'Fast Food',
  'American',
  'Italian',
  'Chinese',
  'Thai',
  'Mexican',
  'Other',
] as const;

// Dining Occasions
export const DINING_OCCASIONS = [
  'Date Night',
  'Family',
  'Friends',
  'Quick Bite',
  'Business',
  'Casual',
] as const;

