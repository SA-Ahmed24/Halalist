import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { Craving } from '../../types/social';
import { SparkleIcon } from '../ui/Icons';

interface CravingBubbleProps {
  craving: Craving;
  onSuggestPress?: () => void;
}

const CravingBubble: React.FC<CravingBubbleProps> = ({
  craving,
  onSuggestPress,
}) => {
  const { colors } = useTheme();

  const formatTimeRemaining = (expiresAt: string) => {
    const expires = new Date(expiresAt);
    const now = new Date();
    const diffMs = expires.getTime() - now.getTime();
    const diffHours = Math.floor(diffMs / 3600000);
    const diffMins = Math.floor((diffMs % 3600000) / 60000);

    if (diffHours > 0) {
      return `${diffHours}h left`;
    }
    if (diffMins > 0) {
      return `${diffMins}m left`;
    }
    return 'Expired';
  };

  const userName = craving.user?.username || 'Someone';
  const timeRemaining = formatTimeRemaining(craving.expires_at);
  const isExpired = new Date(craving.expires_at) < new Date();
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 24,
        paddingHorizontal: 8,
        paddingVertical: 8,
        marginRight: 12,
        minWidth: 280,
        borderWidth: 1.5,
        borderColor: isExpired ? colors.divider : colors.primary,
        opacity: isExpired ? 0.6 : 1,
        shadowColor: colors.glowPrimary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: isExpired ? 0.05 : 0.15,
        shadowRadius: 4,
        elevation: isExpired ? 1 : 2,
      }}
    >
      {/* Avatar */}
      {isExpired ? (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.divider,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 8,
            flexShrink: 0,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontFamily: 'Outfit-Bold',
              color: colors.textTertiary,
            }}
          >
            {userInitial}
          </Text>
        </View>
      ) : (
        <LinearGradient
          colors={[colors.gradient1, colors.gradient2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 8,
            flexShrink: 0,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontFamily: 'Outfit-Bold',
              color: colors.textInverse,
            }}
          >
            {userInitial}
          </Text>
        </LinearGradient>
      )}

      {/* Content */}
      <View style={{ flex: 1, marginRight: 8 }}>
        {/* User name */}
        <Text
          style={{
            fontSize: 12,
            fontFamily: 'Outfit-SemiBold',
            color: isExpired ? colors.textTertiary : colors.primary,
            marginBottom: 2,
          }}
          numberOfLines={1}
        >
          {userName}
        </Text>

        {/* Craving text */}
        <Text
          style={{
            fontSize: 13,
            fontFamily: 'DMSans-Medium',
            color: isExpired ? colors.textTertiary : colors.text,
            marginBottom: 6,
            lineHeight: 17,
          }}
          numberOfLines={2}
        >
          {craving.text}
        </Text>

        {/* Cuisine tag */}
        {craving.cuisine_type && (
          <View
            style={{
              alignSelf: 'flex-start',
              backgroundColor: isExpired ? colors.divider : colors.primaryLight,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 6,
              marginBottom: 6,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontFamily: 'DMSans-SemiBold',
                color: isExpired ? colors.textTertiary : colors.text,
              }}
            >
              {craving.cuisine_type}
            </Text>
          </View>
        )}

        {/* Time remaining */}
        <Text
          style={{
            fontSize: 10,
            fontFamily: 'DMSans-Regular',
            color: isExpired ? colors.textTertiary : colors.textTertiary,
          }}
        >
          {timeRemaining}
        </Text>
      </View>

      {/* Suggest Button */}
      {!isExpired ? (
        <LinearGradient
          colors={[colors.gradient1, colors.gradient2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            justifyContent: 'center',
            alignItems: 'center',
            flexShrink: 0,
            shadowColor: colors.glowPrimary,
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.2,
            shadowRadius: 4,
            elevation: 2,
          }}
        >
          <TouchableOpacity
            onPress={onSuggestPress}
            style={{ justifyContent: 'center', alignItems: 'center' }}
          >
            <SparkleIcon size={18} color={colors.textInverse} />
          </TouchableOpacity>
        </LinearGradient>
      ) : (
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: colors.divider,
            justifyContent: 'center',
            alignItems: 'center',
            flexShrink: 0,
            opacity: 0.5,
          }}
        >
          <SparkleIcon size={18} color={colors.textTertiary} />
        </View>
      )}
    </View>
  );
};

export default CravingBubble;
