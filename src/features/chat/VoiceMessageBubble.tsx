import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Audio } from 'expo-av';
import { Pause, Play } from 'lucide-react-native';
import { audioPlayerManager } from './audioPlayerManager';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import { getMediaHeaders } from '@/utils/mediaUrl';
import { formatAudioDuration, parseWaveformJson } from '@/utils/waveformHelper';

export interface VoiceMessageBubbleProps {
  uri: string;
  durationSeconds?: number;
  waveformJson?: string | null;
  isSentByMe: boolean;
}

export function VoiceMessageBubble({
  uri,
  durationSeconds = 0,
  waveformJson,
  isSentByMe,
}: VoiceMessageBubbleProps) {
  const { colors } = useTheme();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0); // 0 to 1
  const [currentPositionSec, setCurrentPositionSec] = useState(0);

  const soundRef = useRef<Audio.Sound | null>(null);
  const bars = parseWaveformJson(waveformJson, 36);

  useEffect(() => {
    const unregister = audioPlayerManager.registerStopListener(() => {
      setIsPlaying(false);
      setPlaybackProgress(0);
      setCurrentPositionSec(0);
    });

    return () => {
      unregister();
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => undefined);
      }
    };
  }, []);

  const handleTogglePlay = async () => {
    if (isLoading) return;

    if (isPlaying && soundRef.current) {
      await soundRef.current.pauseAsync();
      setIsPlaying(false);
      return;
    }

    try {
      setIsLoading(true);

      if (!soundRef.current) {
        await Audio.setAudioModeAsync({
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
        });

        const headers = getMediaHeaders(uri);
        const { sound } = await Audio.Sound.createAsync(
          { uri, headers },
          { shouldPlay: true, progressUpdateIntervalMillis: 100 },
          (status) => {
            if (status.isLoaded) {
              if (status.durationMillis && status.durationMillis > 0) {
                const progress = status.positionMillis / status.durationMillis;
                setPlaybackProgress(progress);
                setCurrentPositionSec(Math.round(status.positionMillis / 1000));
              }
              if (status.didJustFinish) {
                setIsPlaying(false);
                setPlaybackProgress(0);
                setCurrentPositionSec(0);
              }
            }
          }
        );

        soundRef.current = sound;
        await audioPlayerManager.playSound(sound, uri, () => {
          setIsPlaying(false);
          setPlaybackProgress(0);
          setCurrentPositionSec(0);
        });
      } else {
        await audioPlayerManager.playSound(soundRef.current, uri);
        await soundRef.current.playAsync();
      }

      setIsPlaying(true);
    } catch (err) {
      console.warn('Failed to play voice message:', err);
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  };

  const activeBarCount = Math.floor(bars.length * playbackProgress);
  const displayDuration = isPlaying
    ? formatAudioDuration(currentPositionSec)
    : formatAudioDuration(durationSeconds);

  const primaryColor = isSentByMe ? colors.primary : colors.primaryDark;
  const inactiveBarColor = isSentByMe ? '#BFDBFE' : colors.border;
  const activeBarColor = primaryColor;

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handleTogglePlay}
        style={[
          styles.playButton,
          { backgroundColor: isSentByMe ? colors.primary : colors.surfaceSecondary },
        ]}
        accessibilityLabel={isPlaying ? 'Tạm dừng tin nhắn thoại' : 'Phát tin nhắn thoại'}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={isSentByMe ? '#FFFFFF' : colors.primary} />
        ) : isPlaying ? (
          <Pause size={18} color={isSentByMe ? '#FFFFFF' : colors.primary} />
        ) : (
          <Play size={18} color={isSentByMe ? '#FFFFFF' : colors.primary} style={{ marginLeft: 2 }} />
        )}
      </Pressable>

      <View style={styles.waveformContainer}>
        <View style={styles.barsRow}>
          {bars.map((heightNorm, idx) => {
            const barHeight = Math.max(4, Math.round(heightNorm * 24));
            const isPlayed = idx <= activeBarCount;
            return (
              <View
                key={idx}
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor: isPlayed ? activeBarColor : inactiveBarColor,
                  },
                ]}
              />
            );
          })}
        </View>

        <Text style={[styles.durationText, { color: isSentByMe ? colors.primary : colors.muted }]}>
          {displayDuration}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.xs,
    minWidth: 190,
    maxWidth: 240,
    gap: Spacing.sm,
  },
  playButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveformContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 26,
    gap: 2,
  },
  bar: {
    width: 3,
    borderRadius: Radius.xs,
  },
  durationText: {
    ...Typography.xs,
    fontWeight: '600',
    marginTop: 2,
  },
});
