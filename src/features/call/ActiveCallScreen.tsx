import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Camera,
  CameraOff,
  ChevronDown,
  Maximize2,
  Mic,
  MicOff,
  PhoneOff,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react-native';
import { RTCView } from 'react-native-webrtc';
import { UserAvatar } from '@/components/common/UserAvatar';
import type {
  CallLifecycleState,
  CallPartnerInfo,
  RtcMediaStream,
} from '@/hooks/useCallSignaling';
import type { CallType } from '@/types';
import { formatAudioDuration } from '@/utils/waveformHelper';
import { Radius, Spacing, Typography } from '@/theme/tokens';

export interface ActiveCallScreenProps {
  visible: boolean;
  callState: CallLifecycleState;
  callType: CallType;
  partnerInfo: CallPartnerInfo;
  durationSeconds: number;
  localStream: RtcMediaStream | null;
  remoteStream: RtcMediaStream | null;
  isMuted: boolean;
  isVideoOff: boolean;
  isMinimized: boolean;
  onEndCall: (reason?: string) => void;
  onToggleMute: () => void;
  onToggleVideo: () => void;
  onSwitchCamera: () => void;
  onToggleMinimize: () => void;
}

export function ActiveCallScreen({
  visible,
  callState,
  callType,
  partnerInfo,
  durationSeconds,
  localStream,
  remoteStream,
  isMuted,
  isVideoOff,
  isMinimized,
  onEndCall,
  onToggleMute,
  onToggleVideo,
  onSwitchCamera,
  onToggleMinimize,
}: ActiveCallScreenProps) {
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const isVideo = callType === 'Video';

  if (!visible || callState === 'IDLE') {
    return null;
  }

  // Helper status text in Vietnamese
  const getStatusText = () => {
    switch (callState) {
      case 'CALLING_OUTGOING':
        return 'Đang gọi...';
      case 'CONNECTING':
        return 'Đang kết nối...';
      case 'CONNECTED':
        return formatAudioDuration(durationSeconds);
      case 'ENDED':
        return 'Cuộc gọi đã kết thúc';
      default:
        return '';
    }
  };

  // Safe stream URL extraction
  const remoteStreamUrl = (remoteStream as unknown as { toURL?: () => string })?.toURL?.();
  const localStreamUrl = (localStream as unknown as { toURL?: () => string })?.toURL?.();

  // Minimized PiP View
  if (isMinimized) {
    return (
      <Pressable
        onPress={onToggleMinimize}
        style={styles.minimizedContainer}
        accessibilityLabel="Mở rộng cuộc gọi"
      >
        {isVideo && remoteStreamUrl ? (
          <RTCView
            streamURL={remoteStreamUrl}
            objectFit="cover"
            style={styles.minimizedVideo}
          />
        ) : (
          <View style={styles.minimizedAvatarBox}>
            <UserAvatar
              uri={partnerInfo.avatarUrl}
              name={partnerInfo.displayName}
              size={40}
              showOnlineDot={false}
            />
          </View>
        )}
        <View style={styles.minimizedMeta}>
          <Text style={styles.minimizedName} numberOfLines={1}>
            {partnerInfo.displayName}
          </Text>
          <Text style={styles.minimizedTimer}>{getStatusText()}</Text>
        </View>
        <Maximize2 size={16} color="#FFFFFF" style={styles.minimizedExpandIcon} />
      </Pressable>
    );
  }

  // Full Screen View
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      onRequestClose={onToggleMinimize}
    >
      <View style={styles.fullScreenContainer}>
        {/* Remote Video Background if video call and connected */}
        {isVideo && remoteStreamUrl && callState === 'CONNECTED' ? (
          <RTCView
            streamURL={remoteStreamUrl}
            objectFit="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.darkBg]} />
        )}

        {/* Top Header */}
        <View style={styles.topHeader}>
          <Pressable
            onPress={onToggleMinimize}
            hitSlop={12}
            style={styles.iconCircle}
            accessibilityLabel="Thu nhỏ cuộc gọi"
          >
            <ChevronDown size={24} color="#FFFFFF" />
          </Pressable>

          <View style={styles.callerHeaderInfo}>
            <Text style={styles.headerName} numberOfLines={1}>
              {partnerInfo.displayName || 'Người dùng Zola'}
            </Text>
            <Text style={styles.headerStatus}>{getStatusText()}</Text>
          </View>

          <View style={{ width: 40 }} />
        </View>

        {/* Local Stream PiP for Video Call */}
        {isVideo && localStreamUrl && !isVideoOff && (
          <View style={styles.localPipContainer}>
            <RTCView
              streamURL={localStreamUrl}
              mirror
              objectFit="cover"
              style={styles.localPipVideo}
            />
          </View>
        )}

        {/* Voice Call Avatar or Video Connecting Placeholder */}
        {(!isVideo || !remoteStreamUrl || callState !== 'CONNECTED') && (
          <View style={styles.centerSection}>
            <View style={styles.avatarRing}>
              <UserAvatar
                uri={partnerInfo.avatarUrl}
                name={partnerInfo.displayName}
                size={120}
                showOnlineDot={false}
              />
            </View>
            <Text style={styles.centerName}>
              {partnerInfo.displayName || 'Người dùng Zola'}
            </Text>
            <Text style={styles.centerStatus}>{getStatusText()}</Text>
          </View>
        )}

        {/* Bottom Control Bar */}
        <View style={styles.bottomControls}>
          <View style={styles.controlsRow}>
            {/* Mute Toggle */}
            <Pressable
              onPress={onToggleMute}
              style={[
                styles.controlButton,
                isMuted && styles.controlButtonActive,
              ]}
              accessibilityLabel={isMuted ? 'Bật Mic' : 'Tắt Mic'}
            >
              {isMuted ? (
                <MicOff size={24} color="#EF4444" />
              ) : (
                <Mic size={24} color="#FFFFFF" />
              )}
            </Pressable>

            {/* Video Toggle (Video call only) */}
            {isVideo && (
              <Pressable
                onPress={onToggleVideo}
                style={[
                  styles.controlButton,
                  isVideoOff && styles.controlButtonActive,
                ]}
                accessibilityLabel={isVideoOff ? 'Bật Camera' : 'Tắt Camera'}
              >
                {isVideoOff ? (
                  <CameraOff size={24} color="#EF4444" />
                ) : (
                  <Camera size={24} color="#FFFFFF" />
                )}
              </Pressable>
            )}

            {/* Switch Camera (Video call only) */}
            {isVideo && !isVideoOff && (
              <Pressable
                onPress={onSwitchCamera}
                style={styles.controlButton}
                accessibilityLabel="Đổi Camera"
              >
                <RefreshCw size={24} color="#FFFFFF" />
              </Pressable>
            )}

            {/* Speakerphone Toggle */}
            <Pressable
              onPress={() => setIsSpeakerOn((prev) => !prev)}
              style={[
                styles.controlButton,
                !isSpeakerOn && styles.controlButtonActive,
              ]}
              accessibilityLabel={isSpeakerOn ? 'Tắt Loa Ngoài' : 'Bật Loa Ngoài'}
            >
              {isSpeakerOn ? (
                <Volume2 size={24} color="#FFFFFF" />
              ) : (
                <VolumeX size={24} color="#EF4444" />
              )}
            </Pressable>

            {/* End Call Button */}
            <Pressable
              onPress={() => onEndCall('UserHangup')}
              style={styles.endCallButton}
              accessibilityLabel="Kết thúc cuộc gọi"
            >
              <PhoneOff size={28} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'space-between',
  },
  darkBg: {
    backgroundColor: '#0F172A',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 54,
    paddingHorizontal: Spacing.lg,
    zIndex: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  callerHeaderInfo: {
    alignItems: 'center',
  },
  headerName: {
    color: '#FFFFFF',
    ...Typography.lg,
    fontWeight: '700',
  },
  headerStatus: {
    color: '#CBD5E1',
    ...Typography.xs,
    marginTop: 2,
    fontWeight: '500',
  },
  localPipContainer: {
    position: 'absolute',
    top: 110,
    right: 20,
    width: 100,
    height: 140,
    borderRadius: Radius.md,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#1E293B',
    zIndex: 20,
    elevation: 10,
  },
  localPipVideo: {
    width: '100%',
    height: '100%',
  },
  centerSection: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  avatarRing: {
    marginBottom: Spacing.lg,
    shadowColor: '#0068FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 25,
    elevation: 8,
  },
  centerName: {
    color: '#FFFFFF',
    ...Typography.xl,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  centerStatus: {
    color: '#94A3B8',
    ...Typography.sm,
    fontWeight: '500',
  },
  bottomControls: {
    paddingBottom: 48,
    paddingHorizontal: Spacing.lg,
    zIndex: 10,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingVertical: Spacing.lg,
    borderRadius: Radius.full,
  },
  controlButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlButtonActive: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
  },
  endCallButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  minimizedContainer: {
    position: 'absolute',
    top: 50,
    right: 16,
    width: 170,
    height: 60,
    backgroundColor: '#1E293BEE',
    borderRadius: Radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
    zIndex: 9999,
  },
  minimizedVideo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  minimizedAvatarBox: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  minimizedMeta: {
    flex: 1,
    marginLeft: Spacing.xs,
  },
  minimizedName: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  minimizedTimer: {
    color: '#22C55E',
    fontSize: 10,
    fontWeight: '600',
  },
  minimizedExpandIcon: {
    marginRight: Spacing.xs,
  },
});
