// ============================================================
// HALALIST DESIGN SYSTEM — Bold Playful (Dark + Light)
// ============================================================

export type ThemeMode = 'dark' | 'light';

// Shared brand colors
const Brand = {
  saffron: '#E8913A',
  saffronLight: '#F2A85A',
  saffronDark: '#C47528',
  coral: '#FF6B6B',
  violet: '#A78BFA',
  violetDark: '#7C3AED',
  pistachio: '#7EC8A0',
  pistachioLight: '#A8DBC0',
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
};

// Dark theme palette
const DarkColors = {
  // Brand
  ...Brand,
  primary: Brand.saffron,
  primaryLight: Brand.saffronLight,
  primaryDark: Brand.saffronDark,
  accent: Brand.violet,
  accentLight: Brand.violetDark,
  gradient1: Brand.saffron,
  gradient2: Brand.coral,
  gradient3: Brand.violet,

  // Backgrounds
  background: '#0F0A1A',
  backgroundElevated: '#170F28',
  surface: 'rgba(255, 255, 255, 0.04)',
  surfaceBorder: 'rgba(255, 255, 255, 0.06)',
  surfaceHover: 'rgba(255, 255, 255, 0.08)',
  surfaceActive: 'rgba(255, 255, 255, 0.12)',

  // Text
  text: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.6)',
  textTertiary: 'rgba(255, 255, 255, 0.35)',
  textInverse: '#0F0A1A',

  // UI Elements
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.15)',
  divider: 'rgba(255, 255, 255, 0.06)',
  shadow: 'rgba(0, 0, 0, 0.4)',
  shadowDark: 'rgba(0, 0, 0, 0.6)',
  overlay: 'rgba(0, 0, 0, 0.6)',

  // Tab bar
  tabBar: 'rgba(255, 255, 255, 0.06)',
  tabBarBorder: 'rgba(255, 255, 255, 0.08)',
  tabInactive: 'rgba(255, 255, 255, 0.3)',
  tabActive: Brand.saffron,

  // Cards
  cardBackground: 'rgba(255, 255, 255, 0.04)',
  cardBorder: 'rgba(255, 255, 255, 0.06)',

  // Status
  successBg: 'rgba(16, 185, 129, 0.15)',
  successBorder: 'rgba(16, 185, 129, 0.3)',
  successText: '#10B981',
  errorBg: 'rgba(239, 68, 68, 0.15)',
  errorText: '#EF4444',

  // Input
  inputBg: 'rgba(255, 255, 255, 0.06)',
  inputBorder: 'rgba(255, 255, 255, 0.1)',
  inputFocusBorder: Brand.saffron,
  inputPlaceholder: 'rgba(255, 255, 255, 0.3)',

  // Glow effects
  glowPrimary: 'rgba(232, 145, 58, 0.2)',
  glowViolet: 'rgba(167, 139, 250, 0.15)',

  // Backward compatibility aliases
  secondary: '#2D1B3D',
  secondaryLight: '#4A3258',
  textLight: 'rgba(255, 255, 255, 0.35)',
};

// Light theme palette
const LightColors = {
  // Brand
  ...Brand,
  primary: Brand.saffron,
  primaryLight: Brand.saffronLight,
  primaryDark: Brand.saffronDark,
  accent: Brand.violetDark,
  accentLight: Brand.violet,
  gradient1: Brand.saffron,
  gradient2: Brand.coral,
  gradient3: Brand.violetDark,

  // Backgrounds
  background: '#FAFAFA',
  backgroundElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceBorder: '#F0F0F0',
  surfaceHover: '#F5F5F5',
  surfaceActive: '#EEEEEE',

  // Text
  text: '#111111',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textInverse: '#FFFFFF',

  // UI Elements
  border: '#E5E7EB',
  borderStrong: '#D1D5DB',
  divider: '#F3F4F6',
  shadow: 'rgba(0, 0, 0, 0.06)',
  shadowDark: 'rgba(0, 0, 0, 0.12)',
  overlay: 'rgba(0, 0, 0, 0.4)',

  // Tab bar
  tabBar: '#FFFFFF',
  tabBarBorder: '#F0F0F0',
  tabInactive: '#9CA3AF',
  tabActive: Brand.saffron,

  // Cards
  cardBackground: '#FFFFFF',
  cardBorder: '#F0F0F0',

  // Status
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
  successText: '#059669',
  errorBg: '#FEF2F2',
  errorText: '#DC2626',

  // Input
  inputBg: '#F5F5F5',
  inputBorder: '#E5E7EB',
  inputFocusBorder: Brand.saffron,
  inputPlaceholder: '#9CA3AF',

  // Glow effects
  glowPrimary: 'rgba(232, 145, 58, 0.1)',
  glowViolet: 'rgba(124, 58, 237, 0.08)',

  // Backward compatibility aliases
  secondary: '#2D1B3D',
  secondaryLight: '#4A3258',
  textLight: '#9CA3AF',
};

export type ThemeColors = typeof DarkColors;

export const themes: Record<ThemeMode, ThemeColors> = {
  dark: DarkColors,
  light: LightColors,
};

// Legacy export for backward compat during migration
export const Colors = DarkColors;

export const Fonts = {
  outfit: {
    regular: 'Outfit_400Regular',
    medium: 'Outfit_500Medium',
    semiBold: 'Outfit_600SemiBold',
    bold: 'Outfit_700Bold',
    extraBold: 'Outfit_800ExtraBold',
  },
  dmSans: {
    regular: 'DMSans_400Regular',
    medium: 'DMSans_500Medium',
    semiBold: 'DMSans_600SemiBold',
    bold: 'DMSans_700Bold',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  full: 9999,
};

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  }),
};
