import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { Pause, Play } from 'lucide-react-native';
import { audioPlayerManager } from './audioPlayerManager';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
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

  const playerRef = useRef<AudioPlayer | null>(null);
  const bars = parseWaveformJson(waveformJson, 48);

  useEffect(() => {
    const unregister = audioPlayerManager.registerStopListener(() => {
      setIsPlaying(false);
      setPlaybackProgress(0);
      setCurrentPositionSec(0);
    });

    return () => {
      unregister();
      if (playerRef.current) {
        try {
          playerRef.current.pause();
          playerRef.current.remove();
        } catch {
          // Ignore release error
        }
      }
    };
  }, []);

  const handleTogglePlay = async () => {
    if (isLoading) return;

    if (isPlaying && playerRef.current) {
      playerRef.current.pause();
      setIsPlaying(false);
      return;
    }

    try {
      setIsLoading(true);

      if (!playerRef.current) {
        const player = createAudioPlayer({ uri });
        player.addListener('playbackStatusUpdate', (status) => {
          if (status.duration && status.duration > 0) {
            const progress = Math.min(1, Math.max(0, status.currentTime / status.duration));
            setPlaybackProgress(progress);
            setCurrentPositionSec(Math.round(status.currentTime));
          }
          if (status.playbackState === 'ended' || (status.duration && status.currentTime >= status.duration)) {
            setIsPlaying(false);
            setPlaybackProgress(0);
            setCurrentPositionSec(0);
          }
        });
        playerRef.current = player;
      }

      await audioPlayerManager.playSound(playerRef.current, uri, () => {
        setIsPlaying(false);
        setPlaybackProgress(0);
        setCurrentPositionSec(0);
      });

      playerRef.current.play();
      setIsPlaying(true);
    } catch (err) {
      console.warn('Voice playback error:', err);
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  };

  const bubbleBg = isSentByMe ? colors.sentBubble : colors.receivedBubble;
  const textColor = colors.text;
  const iconColor = isSentByMe ? colors.primary : colors.text;
  const barActiveColor = isSentByMe ? colors.primary : colors.text;
  const barInactiveColor = colors.border;

  const displayDuration = currentPositionSec > 0
    ? formatAudioDuration(currentPositionSec)
    : formatAudioDuration(durationSeconds);

  return (
    <View style={[styles.container, { backgroundColor: bubbleBg }]}>
      <Pressable
        onPress={handleTogglePlay}
        style={[
          styles.playButton,
          {
            backgroundColor: isSentByMe
              ? colors.primary + '18'
              : colors.surfaceSecondary,
          },
        ]}
        hitSlop={8}
      >
        {isLoading ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : isPlaying ? (
          <Pause size={18} color={iconColor} />
        ) : (
          <Play size={18} color={iconColor} style={{ marginLeft: 2 }} />
        )}
      </Pressable>

      <View style={styles.waveformWrapper}>
        <View style={styles.barsContainer}>
          {bars.map((heightNorm, index) => {
            const barProgress = index / bars.length;
            const isFilled = barProgress <= playbackProgress;
            const barHeight = Math.max(4, Math.round(heightNorm * 28));

            return (
              <View
                key={index}
                style={[
                  styles.bar,
                  {
                    height: barHeight,
                    backgroundColor: isFilled
                      ? barActiveColor
                      : barInactiveColor,
                  },
                ]}
              />
            );
          })}
        </View>

        <Text style={[styles.durationText, { color: textColor }]}>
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
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.lg,
    maxWidth: 260,
  },
  playButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.xs,
  },
  waveformWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
    gap: 1.5,
  },
  bar: {
    width: 2.5,
    borderRadius: 1.5,
  },
  durationText: {
    ...Typography.xs,
    marginTop: 2,
  },
});
