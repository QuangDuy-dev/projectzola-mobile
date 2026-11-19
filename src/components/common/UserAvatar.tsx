import React, { useEffect, useMemo, useState } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Users } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';

const AVATAR_BG_PALETTE = [
  '#0068FF',
  '#0EA5E9',
  '#10B981',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#6366F1',
  '#14B8A6',
];

function getInitials(name?: string | null): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const first = parts[0][0] ?? '';
  const last = parts[parts.length - 1][0] ?? '';
  return `${first}${last}`.toUpperCase();
}

function getColorFromName(name?: string | null): string {
  const str = (name ?? '').trim();
  if (!str) return AVATAR_BG_PALETTE[0];
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % AVATAR_BG_PALETTE.length;
  return AVATAR_BG_PALETTE[idx];
}

export interface UserAvatarProps {
  uri?: string | null;
  name?: string | null;
  size?: number;
  isOnline?: boolean;
  showOnlineDot?: boolean;
  isGroup?: boolean;
  dotBorderColor?: string;
  style?: StyleProp<ViewStyle>;
}

export function UserAvatar({
  uri,
  name,
  size = 48,
  isOnline = false,
  showOnlineDot = true,
  isGroup = false,
  dotBorderColor,
  style,
}: UserAvatarProps) {
  const { colors } = useTheme();
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [uri]);

  const trimmedUri = uri?.trim() || null;
  const shouldShowImage = Boolean(trimmedUri && !imageError);

  const initials = useMemo(() => getInitials(name), [name]);
  const fallbackBg = useMemo(() => getColorFromName(name), [name]);

  const dotSize = Math.max(10, Math.round(size * 0.25));
  const dotRadius = dotSize / 2;
  const fontSize = Math.max(12, Math.round(size * 0.36));

  return (
    <View
      style={[
        styles.container,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      {shouldShowImage ? (
        <Image
          source={{
            uri: trimmedUri!,
            headers: { 'ngrok-skip-browser-warning': 'true' },
          }}
          style={[
            styles.image,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: colors.skeleton,
            },
          ]}
          contentFit="cover"
          transition={150}
          onError={() => setImageError(true)}
        />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: fallbackBg,
            },
          ]}
        >
          {isGroup && !name?.trim() ? (
            <Users size={Math.round(size * 0.45)} color="#FFFFFF" />
          ) : (
            <Text style={[styles.initials, { fontSize }]} numberOfLines={1}>
              {initials}
            </Text>
          )}
        </View>
      )}

      {showOnlineDot && isOnline && (
        <View
          accessibilityLabel="Đang hoạt động"
          style={[
            styles.onlineDot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotRadius,
              backgroundColor: colors.online,
              borderColor: dotBorderColor ?? colors.surface,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    overflow: 'hidden',
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    borderWidth: 2,
  },
});
