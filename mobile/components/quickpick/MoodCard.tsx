import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../../contexts/ThemeContext';
import { MoodType } from '../../types/quickpick';
import {
  FlameIcon,
  CouchIcon,
  PartyIcon,
  BoltIcon,
  HeartPulseIcon,
  FamilyIcon,
} from '../ui/Icons';

interface MoodCardProps {
  id: MoodType;
  label: string;
  selected: boolean;
  onPress: (id: MoodType) => void;
}

const MoodCard: React.FC<MoodCardProps> = ({
  id,
  label,
  selected,
  onPress,
}) => {
  const { colors } = useTheme();

  const getIconComponent = () => {
    switch (id) {
      case 'adventurous':
        return <FlameIcon size={32} color={selected ? colors.textInverse : colors.text} />;
      case 'comfort':
        return <CouchIcon size={32} color={selected ? colors.textInverse : colors.text} />;
      case 'celebration':
        return <PartyIcon size={32} color={selected ? colors.textInverse : colors.text} />;
      case 'quick':
        return <BoltIcon size={32} color={selected ? colors.textInverse : colors.text} />;
      case 'date':
        return <HeartPulseIcon size={32} color={selected ? colors.textInverse : colors.text} />;
      case 'family':
        return <FamilyIcon size={32} color={selected ? colors.textInverse : colors.text} />;
      default:
        return null;
    }
  };

  if (selected) {
    return (
      <LinearGradient
        colors={[colors.gradient1, colors.gradient2]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          flex: 1,
          paddingVertical: 16,
          paddingHorizontal: 12,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
          borderColor: colors.gradient1,
          marginHorizontal: 6,
          shadowColor: colors.glowPrimary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 5,
        }}
      >
        <TouchableOpacity
          style={{ alignItems: 'center', justifyContent: 'center' }}
          onPress={() => onPress(id)}
          activeOpacity={0.8}
        >
          <View style={{ marginBottom: 8 }}>
            {getIconComponent()}
          </View>
          <Text
            style={{
              fontSize: 13,
              fontFamily: 'Outfit-SemiBold',
              color: colors.textInverse,
              textAlign: 'center',
            }}
          >
            {label}
          </Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  }

  return (
    <TouchableOpacity
      style={{
        flex: 1,
        paddingVertical: 16,
        paddingHorizontal: 12,
        borderRadius: 16,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: colors.surfaceBorder,
        marginHorizontal: 6,
      }}
      onPress={() => onPress(id)}
      activeOpacity={0.8}
    >
      <View style={{ marginBottom: 8 }}>
        {getIconComponent()}
      </View>
      <Text
        style={{
          fontSize: 13,
          fontFamily: 'Outfit-SemiBold',
          color: colors.text,
          textAlign: 'center',
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
};

export default MoodCard;
