/**
 * App-wide configuration constants
 * This file centralizes all configuration that may vary between development and production
 */

export const Config = {
  // API Configuration
  API_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api',

  // App Information
  APP_NAME: 'Halalist',
  APP_VERSION: '1.0.0',

  // External Service Keys
  GOOGLE_PLACES_API_KEY: process.env.EXPO_PUBLIC_GOOGLE_PLACES_KEY || '',

  // File Upload Configuration
  MAX_IMAGE_SIZE: 5 * 1024 * 1024, // 5MB
  MAX_RECEIPT_SIZE: 10 * 1024 * 1024, // 10MB for receipt images

  // API Pagination
  PAGINATION_LIMIT: 20,

  // Location Configuration
  DEFAULT_LATITUDE: 43.6629, // Toronto
  DEFAULT_LONGITUDE: -79.3957,
  DEFAULT_ZOOM_LEVEL: 12,
  NEARBY_SEARCH_RADIUS_KM: 5,

  // Time Configuration (in milliseconds)
  API_TIMEOUT: 30000, // 30 seconds
  LOCATION_TIMEOUT: 15000, // 15 seconds

  // Cache Configuration
  CACHE_DURATION_MINUTES: 30,

  // Feature Flags
  FEATURES: {
    ENABLE_TASTE_CARDS: true,
    ENABLE_BILLING: true,
    ENABLE_GROUPS: true,
    ENABLE_SOCIAL: true,
    ENABLE_QUICK_PICK: true,
    ENABLE_RESTAURANT_DISCOVERY: true,
  },

  // Rating Configuration
  HALAL_RESTAURANTS_MIN_RATING: 3.0,

  // Image Configuration
  IMAGE_CACHE_SIZE: 100 * 1024 * 1024, // 100MB
  PLACEHOLDER_IMAGE: 'https://via.placeholder.com/200?text=Halalist',
};

/**
 * Environment-specific configuration override
 * Can be used to customize behavior based on environment
 */
export const getEnvironmentConfig = () => {
  const isDev = process.env.NODE_ENV === 'development';

  return {
    ...Config,
    // Override for development
    ...(isDev && {
      API_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api',
    }),
  };
};

/**
 * Validation utilities
 */
export const validateConfig = (): string[] => {
  const errors: string[] = [];

  if (!Config.API_URL) {
    errors.push('EXPO_PUBLIC_API_URL is not configured');
  }

  if (!Config.GOOGLE_PLACES_API_KEY) {
    errors.push('EXPO_PUBLIC_GOOGLE_PLACES_KEY is not configured');
  }

  return errors;
};
