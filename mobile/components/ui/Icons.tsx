import React from 'react';
import Svg, { Path, Circle, Rect, G, Defs, LinearGradient, Stop } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

// ── Navigation Icons ──
export const HomeIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M3 9.5L12 3L21 9.5V20C21 20.55 20.55 21 20 21H4C3.45 21 3 20.55 3 20V9.5Z" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M9 21V12H15V21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const SparkleIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L14.4 8.4L21 10L14.4 12.8L12 20L9.6 12.8L3 10L9.6 8.4L12 2Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    <Path d="M19 15L20 17.5L22.5 18L20 19L19 22L18 19L15.5 18L18 17.5L19 15Z" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
  </Svg>
);

export const ChatIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 11.5C21 16.19 16.97 20 12 20C10.82 20 9.69 19.81 8.65 19.45L3 21L4.79 16.52C3.65 15.11 3 13.37 3 11.5C3 6.81 7.03 3 12 3C16.97 3 21 6.81 21 11.5Z" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="8" cy="11.5" r="1" fill={color} />
    <Circle cx="12" cy="11.5" r="1" fill={color} />
    <Circle cx="16" cy="11.5" r="1" fill={color} />
  </Svg>
);

export const GroupIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="9" cy="7" r="3.5" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M2 21V18C2 15.79 3.79 14 6 14H12C14.21 14 16 15.79 16 18V21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="17.5" cy="8.5" r="2.5" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M18 14C20.21 14 22 15.79 22 18V21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const ProfileIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M4 21V19C4 16.79 5.79 15 8 15H16C18.21 15 20 16.79 20 19V21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

// ── UI Icons ──
export const SearchIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="11" cy="11" r="7" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M16 16L21 21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const BellIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 8C18 4.69 15.31 2 12 2C8.69 2 6 4.69 6 8C6 15 3 17 3 17H21C21 17 18 15 18 8Z" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M13.73 21C13.37 21.64 12.74 22 12 22C11.26 22 10.63 21.64 10.27 21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const HeartIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20.84 4.61C20.33 4.1 19.73 3.69 19.07 3.41C18.41 3.13 17.7 2.98 16.98 2.98C16.26 2.98 15.55 3.13 14.89 3.41C14.23 3.69 13.63 4.1 13.12 4.61L12 5.73L10.88 4.61C9.86 3.59 8.49 3 7.06 3C5.62 3 4.26 3.59 3.24 4.61C2.22 5.63 1.63 6.99 1.63 8.43C1.63 9.86 2.22 11.23 3.24 12.25L12 21.01L20.76 12.25C21.27 11.74 21.68 11.14 21.96 10.48C22.24 9.82 22.39 9.11 22.39 8.39C22.39 7.67 22.24 6.96 21.96 6.3C21.68 5.64 21.27 5.04 20.76 4.53L20.84 4.61Z" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const HeartFilledIcon = ({ size = 24, color = '#FF6B6B' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M20.84 4.61C20.33 4.1 19.73 3.69 19.07 3.41C18.41 3.13 17.7 2.98 16.98 2.98C16.26 2.98 15.55 3.13 14.89 3.41C14.23 3.69 13.63 4.1 13.12 4.61L12 5.73L10.88 4.61C9.86 3.59 8.49 3 7.06 3C5.62 3 4.26 3.59 3.24 4.61C2.22 5.63 1.63 6.99 1.63 8.43C1.63 9.86 2.22 11.23 3.24 12.25L12 21.01L20.76 12.25C21.27 11.74 21.68 11.14 21.96 10.48C22.24 9.82 22.39 9.11 22.39 8.39C22.39 7.67 22.24 6.96 21.96 6.3C21.68 5.64 21.27 5.04 20.76 4.53L20.84 4.61Z" />
  </Svg>
);

export const FilterIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 6H20" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M7 12H17" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M10 18H14" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const ChevronRightIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 5L16 12L9 19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const PlusIcon = ({ size = 24, color = '#fff', strokeWidth = 2.5 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 5V19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M5 12H19" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const SettingsIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="3" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 1V3M12 21V23M4.22 4.22L5.64 5.64M18.36 18.36L19.78 19.78M1 12H3M21 12H23M4.22 19.78L5.64 18.36M18.36 5.64L19.78 4.22" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const BookmarkIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 3H19C19.55 3 20 3.45 20 4V21L12 17L4 21V4C4 3.45 4.45 3 5 3Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const MapPinIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2Z" stroke={color} strokeWidth={strokeWidth} />
    <Circle cx="12" cy="9" r="2.5" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const ShareIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 12V20C4 20.55 4.45 21 5 21H19C19.55 21 20 20.55 20 20V12" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M12 3V15" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M8 7L12 3L16 7" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const WalletIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="5" width="20" height="16" rx="2" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M2 10H22" stroke={color} strokeWidth={strokeWidth} />
    <Circle cx="17" cy="15" r="1.5" fill={color} />
  </Svg>
);

export const StarIcon = ({ size = 24, color = '#E8913A' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 2L14.9 8.6L22 9.3L16.8 14L18.2 21L12 17.5L5.8 21L7.2 14L2 9.3L9.1 8.6L12 2Z" />
  </Svg>
);

export const StarOutlineIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2L14.9 8.6L22 9.3L16.8 14L18.2 21L12 17.5L5.8 21L7.2 14L2 9.3L9.1 8.6L12 2Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const CheckCircleIcon = ({ size = 24, color = '#10B981', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M8 12L11 15L16 9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const LogoutIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 21H5C3.89 21 3 20.11 3 19V5C3 3.89 3.89 3 5 3H9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M16 17L21 12L16 7" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M21 12H9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const HelpIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M9 9C9 7.34 10.34 6 12 6C13.66 6 15 7.34 15 9C15 10.31 14.18 11.42 13 11.83V13" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Circle cx="12" cy="16.5" r="0.5" fill={color} stroke={color} strokeWidth="1" />
  </Svg>
);

export const GiftIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="8" width="18" height="13" rx="1" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 8V21" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M3 13H21" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 8C12 8 12 5 9.5 4C7 3 6 5 7.5 6.5C9 8 12 8 12 8Z" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 8C12 8 12 5 14.5 4C17 3 18 5 16.5 6.5C15 8 12 8 12 8Z" stroke={color} strokeWidth={strokeWidth} />
  </Svg>
);

export const EditIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M11 4H4C3.45 4 3 4.45 3 5V20C3 20.55 3.45 21 4 21H19C19.55 21 20 20.55 20 20V13" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    <Path d="M17.5 2.5L21.5 6.5L12 16H8V12L17.5 2.5Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

export const SunIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth={strokeWidth} />
    <Path d="M12 2V4M12 20V22M4.93 4.93L6.34 6.34M17.66 17.66L19.07 19.07M2 12H4M20 12H22M4.93 19.07L6.34 17.66M17.66 6.34L19.07 4.93" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
  </Svg>
);

export const MoonIcon = ({ size = 24, color = '#fff', strokeWidth = 2 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 12.79C20.84 14.47 20.2 16.07 19.15 17.39C18.1 18.72 16.69 19.71 15.08 20.25C13.47 20.8 11.75 20.88 10.1 20.48C8.45 20.08 6.95 19.22 5.76 18C4.58 16.78 3.76 15.26 3.4 13.59C3.04 11.93 3.16 10.2 3.74 8.61C4.32 7.01 5.34 5.63 6.69 4.62C8.04 3.61 9.66 3.01 11.34 2.89C10.07 4.36 9.38 6.24 9.4 8.18C9.42 10.11 10.15 11.98 11.45 13.42C12.76 14.86 14.55 15.78 16.49 15.99C18.43 16.2 20.38 15.69 21 12.79Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
  </Svg>
);

// ── Mood Icons (SVG-based replacements for emojis) ──
export const FlameIcon = ({ size = 32, color = '#FF6B6B' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M12 23C16.5 23 20 19.5 20 15.5C20 11 16 7 14 4C13 6 11.5 7 10 7C8.5 7 7 5.5 7 4C5 7 4 10 4 12.5C4 18 7.5 23 12 23Z" />
    <Path d="M12 23C14.5 23 16 21 16 18.5C16 16 14 14 13 12.5C12.5 13.5 11.5 14.5 11 14.5C10.5 14.5 10 14 10 13C9 14 8 15.5 8 17.5C8 20.5 9.5 23 12 23Z" fill="rgba(255,255,255,0.3)" />
  </Svg>
);

export const CouchIcon = ({ size = 32, color = '#A78BFA' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 12V8C4 6.9 4.9 6 6 6H18C19.1 6 20 6.9 20 8V12" stroke={color} strokeWidth={2} />
    <Path d="M2 12C2 11.45 2.45 11 3 11C3.55 11 4 11.45 4 12V16H20V12C20 11.45 20.45 11 21 11C21.55 11 22 11.45 22 12V18H2V12Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M6 18V20" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M18 18V20" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);

export const PartyIcon = ({ size = 32, color = '#F59E0B' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 20L8 4" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M4 20C7 18 10 17 13 18C16 19 19 17 20 14" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Circle cx="16" cy="5" r="1.5" fill={color} />
    <Circle cx="20" cy="8" r="1" fill={color} />
    <Circle cx="13" cy="3" r="1" fill={color} />
  </Svg>
);

export const BoltIcon = ({ size = 32, color = '#E8913A' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <Path d="M13 2L4 14H12L11 22L20 10H12L13 2Z" />
  </Svg>
);

export const HeartPulseIcon = ({ size = 32, color = '#FF6B6B' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M20.84 4.61C19.82 3.59 18.45 3 17 3C15.55 3 14.18 3.59 13.16 4.61L12 5.77L10.84 4.61C8.72 2.49 5.28 2.49 3.16 4.61C1.04 6.73 1.04 10.17 3.16 12.29L12 21.13L20.84 12.29C22.96 10.17 22.96 6.73 20.84 4.61Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M6 12H9L10 10L12 14L14 11H18" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const FamilyIcon = ({ size = 32, color = '#7EC8A0' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="8" cy="5" r="2.5" stroke={color} strokeWidth={2} />
    <Circle cx="16" cy="5" r="2.5" stroke={color} strokeWidth={2} />
    <Path d="M3 21V17C3 15.34 4.34 14 6 14H10C11.66 14 13 15.34 13 17V21" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M13 21V17C13 15.34 14.34 14 16 14H18C19.66 14 21 15.34 21 17V21" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Circle cx="12" cy="11" r="1.5" stroke={color} strokeWidth={1.5} />
  </Svg>
);

// ── Category Icons ──
export const FoodPlateIcon = ({ size = 28, color = '#E8913A' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="14" r="8" stroke={color} strokeWidth={2} />
    <Path d="M12 6V2" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M9 10C10 8 14 8 15 10" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

export const CurryIcon = ({ size = 28, color = '#F59E0B' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M5 12C5 8.13 8.13 5 12 5C15.87 5 19 8.13 19 12H5Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M3 12H21" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M7 12V18C7 19.1 7.9 20 9 20H15C16.1 20 17 19.1 17 18V12" stroke={color} strokeWidth={2} />
    <Path d="M9 8C10 7 12 7 14 8" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

export const KebabIcon = ({ size = 28, color = '#E8913A' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M12 2V22" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Rect x="8" y="5" width="8" height="4" rx="2" stroke={color} strokeWidth={2} />
    <Rect x="8" y="11" width="8" height="4" rx="2" stroke={color} strokeWidth={2} />
    <Rect x="9" y="17" width="6" height="3" rx="1.5" stroke={color} strokeWidth={2} />
  </Svg>
);

export const BurgerIcon = ({ size = 28, color = '#FF6B6B' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 12H20" stroke={color} strokeWidth={2} strokeLinecap="round" />
    <Path d="M5 12C5 8 8 5 12 5C16 5 19 8 19 12" stroke={color} strokeWidth={2} />
    <Path d="M4 15H20L19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19L4 15Z" stroke={color} strokeWidth={2} strokeLinejoin="round" />
    <Path d="M6 12L8 15" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    <Path d="M12 12V15" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
    <Path d="M18 12L16 15" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
  </Svg>
);

// ── Halal Badge ──
export const HalalCheckIcon = ({ size = 16, color = '#10B981' }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M9 12L11 14L15 10" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth={2} />
  </Svg>
);
