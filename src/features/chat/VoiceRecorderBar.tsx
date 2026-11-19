import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  useAudioRecorder,
} from 'expo-audio';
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

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef(0);
  const amplitudesRef = useRef<number[]>([]);

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY, (status) => {
    // Amplitude tracking if available
    amplitudesRef.current.push(0.5);
    setAmplitudes([...amplitudesRef.current.slice(-20)]);
  });

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  const startRecording = async () => {
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        onCancel();
        return;
      }

      await recorder.prepareToRecordAsync();
      recorder.record();

      timerRef.current = setInterval(() => {
        setDuration((prev) => {
          if (prev >= 300) {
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
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      try {
        if (recorder.isRecording) {
          recorder.stop().catch(() => undefined);
        }
      } catch {
        // Ignore stop error on unmount
      }
    };
  }, []);

  const handleCancel = async () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    try {
      if (recorder.isRecording) {
        await recorder.stop();
      }
    } catch {
      // Ignore stop error
    }
    onCancel();
  };

  const handleFinishRecording = async () => {
    if (isSending) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    try {
      setIsSending(true);
      await recorder.stop();
      const uri = recorder.uri;

      if (!uri) {
        onCancel();
        return;
      }

      const totalDuration = Math.max(1, durationRef.current);
      const waveformArray = normalizeWaveform(amplitudesRef.current, 48);
      const waveformJson = JSON.stringify(waveformArray);

      const file: UploadableFile = {
        uri,
        name: `voice_${Date.now()}.m4a`,
        type: 'audio/m4a',
      };

      await onSend(file, totalDuration, waveformJson);
    } catch (err) {
      console.warn('Failed to send voice recording:', err);
    } finally {
      setIsSending(false);
      onCancel();
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <Pressable
        onPress={handleCancel}
        style={[styles.actionBtn, { backgroundColor: colors.surfaceSecondary }]}
        hitSlop={8}
      >
        <Trash2 size={20} color={colors.danger} />
      </Pressable>

      <View style={styles.centerArea}>
        <View style={styles.recDot} />
        <Text style={[styles.durationText, { color: colors.text }]}>
          {formatAudioDuration(duration)}
        </Text>

        <View style={styles.wavePreview}>
          {amplitudes.map((amp, idx) => (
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
        style={[
          styles.actionBtn,
          {
            backgroundColor: isSending ? colors.border : colors.primary,
          },
        ]}
        hitSlop={8}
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
    borderTopWidth: StyleSheet.hairlineWidth,
    minHeight: 56,
  },
  actionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    gap: Spacing.xs,
  },
  recDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  durationText: {
    ...Typography.sm,
    fontWeight: '500',
    minWidth: 40,
  },
  wavePreview: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    gap: 2,
    marginLeft: Spacing.sm,
  },
  liveBar: {
    width: 2.5,
    borderRadius: 1.5,
  },
});
