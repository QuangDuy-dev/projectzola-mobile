import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Audio } from 'expo-av';
import { Mic, Send, Trash2 } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeContext';
import { Radius, Spacing, Typography } from '@/theme/tokens';
import type { UploadableFile } from '@/types';
import { formatAudioDuration, normalizeWaveform } from '@/utils/waveformHelper';

export interface VoiceRecorderBarProps {
  onCancel: () => void;
  onSend: (file: UploadableFile, durationSeconds: number, waveformJson: string) => Promise<void>;
}

export function VoiceRecorderBar({ onCancel, onSend }: VoiceRecorderBarProps) {
  const { colors } = useTheme();
  const [duration, setDuration] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [amplitudes, setAmplitudes] = useState<number[]>([]);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef(0);
  const amplitudesRef = useRef<number[]>([]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) {
        onCancel();
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
        android: {
          ...Audio.RecordingOptionsPresets.HIGH_QUALITY.android,
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
        },
        ios: {
          ...Audio.RecordingOptionsPresets.HIGH_QUALITY.ios,
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
        },
      });

      recording.setOnRecordingStatusUpdate((status) => {
        if (status.isRecording && status.metering != null) {
          // Metering is in dB, typically -160 to 0
          const db = status.metering;
          const normalized = Math.max(0, Math.min(1, (db + 160) / 160));
          amplitudesRef.current.push(normalized);
          setAmplitudes([...amplitudesRef.current.slice(-20)]);
        }
      });
      recording.setProgressUpdateInterval(200);

      await recording.startAsync();
      recordingRef.current = recording;

      timerRef.current = setInterval(() => {
        setDuration((prev) => {
          if (prev >= 300) {
            // Max 300s (5 minutes) reached, auto stop
            void handleFinishRecording();
            return 300;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      console.warn('Failed to start recording:', err);
      onCancel();
    }
  };

  useEffect(() => {
    void startRecording();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recordingRef.current) {
        recordingRef.current.stopAndUnloadAsync().catch(() => undefined);
      }
    };
  }, []);

  const handleFinishRecording = async () => {
    if (isSending || !recordingRef.current) return;
    setIsSending(true);

    try {
      if (timerRef.current) clearInterval(timerRef.current);
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();

      if (!uri) {
        onCancel();
        return;
      }

      const totalDuration = Math.max(1, durationRef.current);
      const normalizedWave = normalizeWaveform(amplitudesRef.current, 48);
      const waveformJson = JSON.stringify(normalizedWave);

      const file: UploadableFile = {
        uri,
        name: `voice_${Date.now()}.m4a`,
        type: 'audio/m4a',
      };

      await onSend(file, totalDuration, waveformJson);
    } catch (err) {
      console.warn('Failed to stop/send voice recording:', err);
      onCancel();
    } finally {
      setIsSending(false);
    }
  };

  const handleCancelRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (recordingRef.current) {
      await recordingRef.current.stopAndUnloadAsync().catch(() => undefined);
      recordingRef.current = null;
    }
    onCancel();
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceSecondary }]}>
      <Pressable
        onPress={handleCancelRecording}
        style={styles.cancelButton}
        accessibilityLabel="Hủy ghi âm"
      >
        <Trash2 size={20} color={colors.danger} />
      </Pressable>

      <View style={styles.recordIndicatorRow}>
        <View style={styles.redDot} />
        <Mic size={18} color={colors.primary} />
        <Text style={[styles.timerText, { color: colors.text }]}>
          {formatAudioDuration(duration)}
        </Text>

        <View style={styles.liveWaveContainer}>
          {amplitudes.slice(-12).map((amp, idx) => (
            <View
              key={idx}
              style={[
                styles.liveBar,
                {
                  height: Math.max(4, Math.round(amp * 20)),
                  backgroundColor: colors.primary,
                },
              ]}
            />
          ))}
        </View>
      </View>

      <Pressable
        onPress={handleFinishRecording}
        disabled={isSending}
        style={[styles.sendButton, { backgroundColor: colors.primary }]}
        accessibilityLabel="Gửi tin nhắn thoại"
      >
        {isSending ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Send size={18} color="#FFFFFF" />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.lg,
    gap: Spacing.md,
  },
  cancelButton: {
    padding: Spacing.sm,
  },
  recordIndicatorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  redDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  timerText: {
    ...Typography.sm,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  liveWaveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: Spacing.sm,
    height: 24,
  },
  liveBar: {
    width: 3,
    borderRadius: Radius.xs,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
