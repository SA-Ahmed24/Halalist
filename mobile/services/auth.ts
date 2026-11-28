import { apiPost, apiGet, apiPut, saveAuthTokens, AuthTokens, User } from './api';

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
  password_confirm: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface SocialAuthRequest {
  token?: string;
  code?: string;
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user?: User;
}

export interface ProfileUpdateRequest {
  firstName?: string;
  lastName?: string;
  avatar?: string;
  bio?: string;
}

export interface OnboardingPreferences {
  cuisinePreferences: string[];
  occasionPreferences: string[];
  dietaryRestrictions: string[];
  budgetRange: string;
}

// Register new user
export const registerUser = async (data: RegisterRequest): Promise<AuthResponse> => {
  try {
    const response = await apiPost<AuthResponse>('auth/register/', data);
    if (response.access && response.refresh) {
      await saveAuthTokens({
        access: response.access,
        refresh: response.refresh,
      });
    }
    return response;
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};

// Login user
export const loginUser = async (data: LoginRequest): Promise<AuthResponse> => {
  try {
    const response = await apiPost<AuthResponse>('auth/login/', data);
    if (response.access && response.refresh) {
      await saveAuthTokens({
        access: response.access,
        refresh: response.refresh,
      });
    }
    return response;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// Google OAuth login
export const googleAuth = async (token: string): Promise<AuthResponse> => {
  try {
    const response = await apiPost<AuthResponse>('auth/google-auth/', {
      token,
    });
    if (response.access && response.refresh) {
      await saveAuthTokens({
        access: response.access,
        refresh: response.refresh,
      });
    }
    return response;
  } catch (error) {
    console.error('Google auth error:', error);
    throw error;
  }
};

// Apple OAuth login
export const appleAuth = async (token: string, code: string): Promise<AuthResponse> => {
  try {
    const response = await apiPost<AuthResponse>('auth/apple-auth/', {
      token,
      code,
    });
    if (response.access && response.refresh) {
      await saveAuthTokens({
        access: response.access,
        refresh: response.refresh,
      });
    }
    return response;
  } catch (error) {
    console.error('Apple auth error:', error);
    throw error;
  }
};

// Get current user profile
export const getProfile = async (): Promise<User> => {
  try {
    const response = await apiGet<User>('auth/profile/');
    return response;
  } catch (error) {
    console.error('Error fetching profile:', error);
    throw error;
  }
};

// Update user profile
export const updateProfile = async (data: ProfileUpdateRequest): Promise<User> => {
  try {
    const response = await apiPut<User>('auth/profile/', data);
    return response;
  } catch (error) {
    console.error('Error updating profile:', error);
    throw error;
  }
};

// Map budget values from frontend format to backend format
const BUDGET_MAP: Record<string, string> = {
  '1': '$',
  '2': '$$',
  '3': '$$$',
  '4': '$$$$',
};

// Submit onboarding preferences
export const submitOnboarding = async (preferences: OnboardingPreferences): Promise<any> => {
  try {
    // Map frontend field names to backend expected format
    const payload = {
      cuisines: preferences.cuisinePreferences,
      dining_occasions: preferences.occasionPreferences,
      dietary_restrictions: preferences.dietaryRestrictions,
      price_range: BUDGET_MAP[preferences.budgetRange] || preferences.budgetRange,
    };
    const response = await apiPost<any>('auth/onboarding/', payload);
    return response;
  } catch (error) {
    console.error('Error submitting onboarding:', error);
    throw error;
  }
};

// Logout (typically just clears tokens on client, but can notify backend)
export const logoutUser = async (): Promise<void> => {
  try {
    // Optionally notify backend
    await apiPost('auth/logout/', {});
  } catch (error) {
    // Logout always succeeds client-side even if backend fails
    console.error('Logout backend error:', error);
  }
};
