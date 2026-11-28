import { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'expo-router';

export default function Index() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        // User is logged in, go to home tab
        router.replace('/(tabs)');
      } else {
        // User is not logged in, go to welcome screen
        router.replace('/(auth)/welcome');
      }
    }
  }, [isAuthenticated, isLoading, router]);

  return null;
}
