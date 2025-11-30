import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { colors } from '../utils/colors';
import { useEffect, useState } from 'react';
import { preferencesService } from '../services/preferences';

export default function Index() {
  const { isAuthenticated, loading, user } = useAuth();
  const [checkingPreferences, setCheckingPreferences] = useState(false);
  const [hasPreferences, setHasPreferences] = useState<boolean | null>(null);

  useEffect(() => {
    const checkPreferences = async () => {
      if (isAuthenticated && user) {
        setCheckingPreferences(true);
        try {
          const prefs = await preferencesService.getPreferences();
          setHasPreferences(prefs !== null);
        } catch (error) {
          console.error('Error checking preferences:', error);
          setHasPreferences(false); // Assume no preferences on error
        } finally {
          setCheckingPreferences(false);
        }
      }
    };

    if (isAuthenticated) {
      checkPreferences();
    }
  }, [isAuthenticated, user]);

  if (loading || checkingPreferences) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isAuthenticated) {
    // If user doesn't have preferences, redirect to onboarding
    if (hasPreferences === false) {
      return <Redirect href="/(auth)/onboarding" />;
    }
    // Otherwise go to main app
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
