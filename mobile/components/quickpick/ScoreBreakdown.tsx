import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Colors, Spacing, Fonts, BorderRadius } from '../../constants/theme';
import { ScoreBreakdown as ScoreBreakdownType } from '../../types/quickpick';

interface ScoreBreakdownProps {
  breakdown: ScoreBreakdownType;
}

const SCORE_LABELS = {
  preference_match: 'Your Taste',
  friends_likes: 'Friends',
  quality_rating: 'Rating',
  trending_score: 'Trending',
  outing_history: 'New to You',
  proximity: 'Nearby',
};

const ScoreBreakdown: React.FC<ScoreBreakdownProps> = ({ breakdown }) => {
  const entries = Object.entries(breakdown) as Array<
    [keyof ScoreBreakdownType, number]
  >;

  return (
    <View style={styles.container}>
      {entries.map(([key, value]) => (
        <View key={key} style={styles.scoreItem}>
          <Text style={styles.label}>
            {SCORE_LABELS[key as keyof typeof SCORE_LABELS]}
          </Text>
          <View style={styles.barContainer}>
            <View
              style={[
                styles.bar,
                {
                  width: `${Math.min(value * 100, 100)}%`,
                  backgroundColor: getScoreColor(value),
                },
              ]}
            />
          </View>
          <Text style={styles.value}>{Math.round(value * 100)}%</Text>
        </View>
      ))}
    </View>
  );
};

const getScoreColor = (score: number): string => {
  if (score >= 0.8) return Colors.primary;
  if (score >= 0.6) return Colors.primaryLight;
  if (score >= 0.4) return Colors.accentLight;
  return Colors.border;
};

const styles = StyleSheet.create({
  container: {
    gap: Spacing.md,
  },
  scoreItem: {
    gap: Spacing.xs,
  },
  label: {
    fontSize: 12,
    fontFamily: Fonts.dmSans.semiBold,
    color: Colors.textSecondary,
    textTransform: 'capitalize',
  },
  barContainer: {
    height: 6,
    backgroundColor: Colors.border,
    borderRadius: BorderRadius.sm,
    overflow: 'hidden',
  },
  bar: {
    height: '100%',
    borderRadius: BorderRadius.sm,
  },
  value: {
    fontSize: 11,
    fontFamily: Fonts.dmSans.medium,
    color: Colors.textLight,
    textAlign: 'right',
  },
});

export default ScoreBreakdown;
