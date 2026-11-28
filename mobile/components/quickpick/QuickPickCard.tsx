import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { Restaurant } from '../../types/restaurant';
import { QuickPickResult } from '../../types/quickpick';
import HalalBadge from '../restaurant/HalalBadge';
import ScoreBreakdown from './ScoreBreakdown';
import { StarIcon, MapPinIcon } from '../ui/Icons';

interface QuickPickCardProps {
  result: QuickPickResult;
  onLetGo: () => void;
  onNextPick: () => void;
  isSmall?: boolean;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 32;

const QuickPickCard: React.FC<QuickPickCardProps> = ({
  result,
  onLetGo,
  onNextPick,
  isSmall = false,
}) => {
  const { colors } = useTheme();
  const restaurant = result.restaurant;
  const priceDisplay = restaurant.price_range
    ? ''.padEnd(restaurant.price_range.length, '$')
    : '$';

  if (isSmall) {
    return (
      <View
        style={{
          paddingHorizontal: 12,
          paddingVertical: 12,
          backgroundColor: colors.surface,
          borderRadius: 16,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: colors.surfaceBorder,
          shadowColor: colors.glowPrimary,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 2,
        }}
      >
        <View style={{ marginBottom: 8 }}>
          <Text
            style={{
              fontSize: 16,
              fontFamily: 'Outfit-SemiBold',
              color: colors.text,
              marginBottom: 4,
            }}
            numberOfLines={1}
          >
            {restaurant.name}
          </Text>
          <Text
            style={{
              fontSize: 12,
              fontFamily: 'DMSans-Medium',
              color: colors.primary,
            }}
          >
            {Math.round(result.match_score)}% Match
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {restaurant.cuisine_type && (
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
                flex: 1,
              }}
              numberOfLines={1}
            >
              {restaurant.cuisine_type}
            </Text>
          )}
          {priceDisplay && (
            <Text
              style={{
                fontSize: 12,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
              }}
            >
              {' • ' + priceDisplay}
            </Text>
          )}
        </View>
      </View>
    );
  }

  const hasPhoto = !!restaurant.photo_url;

  return (
    <View
      style={{
        width: CARD_WIDTH,
        borderRadius: 20,
        backgroundColor: colors.cardBackground,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: colors.cardBorder,
        shadowColor: colors.glowPrimary,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 5,
      }}
    >
      {/* Photo Section */}
      <View style={{ position: 'relative', height: 280 }}>
        {hasPhoto ? (
          <ImageBackground
            source={{ uri: restaurant.photo_url }}
            style={{ flex: 1, justifyContent: 'flex-end' }}
            imageStyle={{ borderTopLeftRadius: 20 }}
          >
            <LinearGradient
              colors={['rgba(0, 0, 0, 0)', 'rgba(45, 27, 61, 0.3)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{ flex: 1 }}
            />
          </ImageBackground>
        ) : (
          <LinearGradient
            colors={[colors.gradient1, colors.gradient2]}
            style={{ flex: 1 }}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
        )}

        {/* Match Score Badge - Top Right */}
        <View
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
          }}
        >
          <LinearGradient
            colors={[colors.gradient1, colors.gradient2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 40,
              width: 80,
              height: 80,
              justifyContent: 'center',
              alignItems: 'center',
              shadowColor: colors.glowPrimary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.25,
              shadowRadius: 6,
              elevation: 3,
            }}
          >
            <View style={{ justifyContent: 'center', alignItems: 'center' }}>
              <Text
                style={{
                  fontSize: 28,
                  fontFamily: 'Outfit-Bold',
                  color: colors.textInverse,
                }}
              >
                {Math.round(result.match_score)}%
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontFamily: 'DMSans-Medium',
                  color: colors.textInverse,
                  marginTop: 4,
                }}
              >
                Match
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Halal Badge - Top Left */}
        <View
          style={{
            position: 'absolute',
            bottom: 16,
            left: 16,
          }}
        >
          <HalalBadge type={restaurant.halal_type} size="small" />
        </View>
      </View>

      {/* Content Section */}
      <View style={{ padding: 16, gap: 12 }}>
        {/* Restaurant Name */}
        <Text
          style={{
            fontSize: 24,
            fontFamily: 'Outfit-Bold',
            color: colors.text,
            lineHeight: 32,
          }}
          numberOfLines={2}
        >
          {restaurant.name}
        </Text>

        {/* Match Explanation */}
        <Text
          style={{
            fontSize: 14,
            fontFamily: 'DMSans-Regular',
            color: colors.textSecondary,
            lineHeight: 20,
          }}
          numberOfLines={2}
        >
          {result.match_explanation}
        </Text>

        {/* Meta Info Row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
          {restaurant.cuisine_type && (
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
              }}
            >
              {restaurant.cuisine_type}
            </Text>
          )}
          {restaurant.cuisine_type &&
            (restaurant.price_range || restaurant.neighborhood) && (
              <Text
                style={{
                  fontSize: 13,
                  fontFamily: 'DMSans-Regular',
                  color: colors.textSecondary,
                }}
              >
                {' • '}
              </Text>
            )}
          {restaurant.price_range && (
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
              }}
            >
              {priceDisplay}
            </Text>
          )}
          {(restaurant.cuisine_type || restaurant.price_range) &&
            restaurant.neighborhood && (
              <Text
                style={{
                  fontSize: 13,
                  fontFamily: 'DMSans-Regular',
                  color: colors.textSecondary,
                }}
              >
                {' • '}
              </Text>
            )}
          {restaurant.neighborhood && (
            <Text
              style={{
                fontSize: 13,
                fontFamily: 'DMSans-Regular',
                color: colors.textSecondary,
                flex: 1,
              }}
              numberOfLines={1}
            >
              {restaurant.neighborhood}
            </Text>
          )}
        </View>

        {/* Distance */}
        {restaurant.distance && (
          <Text
            style={{
              fontSize: 12,
              fontFamily: 'DMSans-Regular',
              color: colors.textTertiary,
            }}
          >
            {restaurant.distance.toFixed(1)} km away
          </Text>
        )}

        {/* Score Breakdown */}
        <View
          style={{
            marginTop: 12,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: colors.divider,
            gap: 12,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontFamily: 'Outfit-SemiBold',
              color: colors.text,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Match Breakdown
          </Text>
          <ScoreBreakdown breakdown={result.score_breakdown} />
        </View>

        {/* Action Buttons */}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
          <TouchableOpacity
            style={{
              flex: 1,
              paddingVertical: 12,
              borderRadius: 16,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderWidth: 1.5,
              borderColor: colors.primary,
            }}
            onPress={onNextPick}
            activeOpacity={0.8}
          >
            <Text
              style={{
                fontSize: 14,
                fontFamily: 'Outfit-SemiBold',
                color: colors.primary,
              }}
            >
              Next Pick
            </Text>
          </TouchableOpacity>
          <LinearGradient
            colors={[colors.gradient1, colors.gradient2]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              flex: 1,
              borderRadius: 16,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <TouchableOpacity
              onPress={onLetGo}
              activeOpacity={0.85}
              style={{ flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%' }}
            >
              <Text
                style={{
                  fontSize: 14,
                  fontFamily: 'Outfit-SemiBold',
                  color: colors.textInverse,
                }}
              >
                Let's Go
              </Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </View>
    </View>
  );
};

export default QuickPickCard;
