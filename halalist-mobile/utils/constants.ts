/**
 * App Constants
 */

// API Configuration
// -----------------------------------------------------------
// SIMULATOR/EMULATOR: Use 'localhost' (default below)
// PHYSICAL DEVICE:    Find your Mac's IP with:
//                     ifconfig | grep "inet " | grep -v 127.0.0.1
//                     Then replace 'localhost' below with that IP.
//                     Also start Django with: python manage.py runserver 0.0.0.0:8000
// -----------------------------------------------------------
const DEV_HOST = 'localhost'; // Change to your Mac's IP for physical device testing

export const API_BASE_URL = __DEV__
  ? `http://${DEV_HOST}:8000/api`
  : 'https://api.halalist.com/api';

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
  GROUP_PICK: '/recommendations/group-pick/',
  PERSONALIZED: '/recommendations/personalized/',

  // Friends
  FRIENDS: '/friends/',
  FRIENDS_SEARCH: '/friends/search/',
  FRIENDS_REQUEST: '/friends/request/',
  FRIENDS_ACCEPT: (id: number) => `/friends/accept/${id}/`,
  FRIEND_LIKED_RESTAURANTS: (id: number) => `/friends/${id}/liked-restaurants/`,

  // Groups
  GROUPS: '/groups/',
  GROUP_DETAIL: (id: number) => `/groups/${id}/`,
  GROUP_MEMBERS: (id: number) => `/groups/${id}/members/`,
  GROUP_OUTINGS: (id: number) => `/groups/${id}/outings/`,

  // Outings
  OUTINGS: '/outings/',
  OUTING_DETAIL: (id: number) => `/outings/${id}/`,
  OUTING_PHOTO: (id: number) => `/outings/${id}/photo/`,
  OUTING_COMPLETE: (id: number) => `/outings/${id}/complete/`,
  OUTING_HISTORY: '/outings/history/',

  // Preferences
  PREFERENCES: '/preferences/',

  // Expenses
  RECEIPTS: '/expenses/receipts/',
  RECEIPT_DETAIL: (outingId: number) => `/expenses/receipts/${outingId}/`,
  RECEIPT_ITEMS: (receiptId: number) => `/expenses/receipts/${receiptId}/`,
  BILLS: '/expenses/bills/',
  BILL_DETAIL: (billId: number) => `/expenses/bills/${billId}/`,
  BILL_ASSIGN_ITEMS: (billId: number) => `/expenses/bills/${billId}/items/`,
  BALANCES: '/expenses/balances/',
  BALANCE_DETAIL: (userId: number) => `/expenses/balances/${userId}/`,
  PAYMENT_HISTORY: '/expenses/history/',
  PAYMENT_SETTLE: (paymentId: number) => `/expenses/payments/${paymentId}/settle/`,

  // Analytics
  ANALYTICS_DASHBOARD: '/analytics/dashboard/',
  ANALYTICS_RESTAURANT_OVERVIEW: (id: number) => `/analytics/restaurants/${id}/overview/`,
  ANALYTICS_METRICS: (id: number) => `/analytics/restaurants/${id}/metrics/`,
  ANALYTICS_DISHES: (id: number) => `/analytics/restaurants/${id}/dishes/`,
  ANALYTICS_DEMOGRAPHICS: (id: number) => `/analytics/restaurants/${id}/demographics/`,
  ANALYTICS_TRENDS: (id: number) => `/analytics/restaurants/${id}/trends/`,
  ANALYTICS_EVENTS: (id: number) => `/analytics/restaurants/${id}/events/`,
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

