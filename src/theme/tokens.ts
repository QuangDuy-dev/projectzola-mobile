export type ThemePalette = {
  primary: string;
  primaryDark: string;
  primaryLight: string;
  header: string;
  headerGradientStart: string;
  headerGradientEnd: string;
  headerText: string;
  bg: string;
  surface: string;
  surfaceSecondary: string;
  sentBubble: string;
  sentBubbleBorder: string;
  receivedBubble: string;
  receivedBubbleBorder: string;
  text: string;
  textSecondary: string;
  muted: string;
  placeholder: string;
  border: string;
  divider: string;
  unreadBadge: string;
  unreadText: string;
  online: string;
  offline: string;
  danger: string;
  warning: string;
  success: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
  pressed: string;
  skeleton: string;
};

export const ZaloColors: { light: ThemePalette; dark: ThemePalette } = {
  light: {
    primary: '#0068FF',
    primaryDark: '#0052CC',
    primaryLight: '#E5F1FF',
    header: '#0068FF',
    headerGradientStart: '#0068FF',
    headerGradientEnd: '#0084FF',
    headerText: '#FFFFFF',
    bg: '#F4F5F7',
    surface: '#FFFFFF',
    surfaceSecondary: '#F9FAFB',
    sentBubble: '#E5F1FF',
    sentBubbleBorder: '#CFE3FF',
    receivedBubble: '#FFFFFF',
    receivedBubbleBorder: '#E5E7EB',
    text: '#111827',
    textSecondary: '#4B5563',
    muted: '#6B7280',
    placeholder: '#9CA3AF',
    border: '#E5E7EB',
    divider: '#F1F3F5',
    unreadBadge: '#EF4444',
    unreadText: '#FFFFFF',
    online: '#22C55E',
    offline: '#9CA3AF',
    danger: '#EF4444',
    warning: '#F59E0B',
    success: '#10B981',
    tabBarBg: '#FFFFFF',
    tabBarBorder: '#E5E7EB',
    tabActive: '#0068FF',
    tabInactive: '#6B7280',
    pressed: '#EDF2F7',
    skeleton: '#E5E7EB',
  },
  dark: {
    primary: '#3B82F6',
    primaryDark: '#2563EB',
    primaryLight: '#1E3A5F',
    header: '#161B22',
    headerGradientStart: '#161B22',
    headerGradientEnd: '#1F2937',
    headerText: '#F9FAFB',
    bg: '#0D1117',
    surface: '#161B22',
    surfaceSecondary: '#1F242D',
    sentBubble: '#1E3A5F',
    sentBubbleBorder: '#2B4C7E',
    receivedBubble: '#21262D',
    receivedBubbleBorder: '#30363D',
    text: '#F3F4F6',
    textSecondary: '#D1D5DB',
    muted: '#9CA3AF',
    placeholder: '#6B7280',
    border: '#30363D',
    divider: '#21262D',
    unreadBadge: '#EF4444',
    unreadText: '#FFFFFF',
    online: '#22C55E',
    offline: '#6B7280',
    danger: '#F87171',
    warning: '#FBBF24',
    success: '#34D399',
    tabBarBg: '#161B22',
    tabBarBorder: '#30363D',
    tabActive: '#3B82F6',
    tabInactive: '#8B949E',
    pressed: '#1F2937',
    skeleton: '#21262D',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const Typography = {
  xs: { fontSize: 11, lineHeight: 15 },
  sm: { fontSize: 13, lineHeight: 18 },
  md: { fontSize: 15, lineHeight: 20 },
  lg: { fontSize: 17, lineHeight: 24 },
  xl: { fontSize: 20, lineHeight: 28 },
  xxl: { fontSize: 24, lineHeight: 32 },
} as const;

export const Shadows = {
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
} as const;
