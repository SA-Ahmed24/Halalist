import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { User } from '../services/api';
import {
  loginUser,
  registerUser,
  googleAuth,
  appleAuth,
  getProfile,
  updateProfile,
  submitOnboarding,
  logoutUser,
  LoginRequest,
  RegisterRequest,
  OnboardingPreferences,
  ProfileUpdateRequest,
} from '../services/auth';
import { initApi } from '../services/api';

export interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  loginWithGoogle: (token: string) => Promise<void>;
  loginWithApple: (token: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfile: (data: ProfileUpdateRequest) => Promise<void>;
  submitUserOnboarding: (prefs: OnboardingPreferences) => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize API and load user on mount
  useEffect(() => {
    const initialize = async () => {
      try {
        // Initialize API with interceptors
        initApi();

        // Check if tokens exist
        const accessToken = await SecureStore.getItemAsync('access_token');

        if (accessToken) {
          // Tokens exist, fetch user profile
          try {
            const profile = await getProfile();
            setUser(profile);
          } catch (error) {
            // Failed to fetch profile, clear tokens
            await SecureStore.deleteItemAsync('access_token');
            await SecureStore.deleteItemAsync('refresh_token');
            setUser(null);
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initialize();
  }, []);

  const login = async (credentials: LoginRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await loginUser(credentials);
      const profile = await getProfile();
      setUser(profile);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: RegisterRequest) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await registerUser(data);
      const profile = await getProfile();
      setUser(profile);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Registration failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (token: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await googleAuth(token);
      const profile = await getProfile();
      setUser(profile);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Google login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithApple = async (token: string, code: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await appleAuth(token, code);
      const profile = await getProfile();
      setUser(profile);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Apple login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await logoutUser();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      // Clear local state regardless of backend response
      setUser(null);
      await SecureStore.deleteItemAsync('access_token');
      await SecureStore.deleteItemAsync('refresh_token');
      setIsLoading(false);
    }
  };

  const updateUserProfile = async (data: ProfileUpdateRequest) => {
    setError(null);
    try {
      const updated = await updateProfile(data);
      setUser(updated);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Profile update failed';
      setError(errorMessage);
      throw err;
    }
  };

  const submitUserOnboarding = async (prefs: OnboardingPreferences) => {
    setError(null);
    try {
      await submitOnboarding(prefs);
      // Refresh user profile to get updated onboarding status
      const profile = await getProfile();
      setUser(profile);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Onboarding submission failed';
      setError(errorMessage);
      throw err;
    }
  };

  const clearError = () => {
    setError(null);
  };

  const value: AuthContextType = {
    user,
    isLoading,
    isAuthenticated: user !== null,
    error,
    login,
    register,
    loginWithGoogle,
    loginWithApple,
    logout,
    updateUserProfile,
    submitUserOnboarding,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
