import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { X } from 'lucide-react-native';
import { getMediaHeaders } from '@/utils/mediaUrl';

export interface MediaLightboxModalProps {
  visible: boolean;
  uri?: string | null;
  onClose: () => void;
}

export function MediaLightboxModal({
  visible,
  uri,
  onClose,
}: MediaLightboxModalProps) {
  if (!uri) return null;

  const isVideo = Boolean(
    uri && (/\.(mp4|mov|webm|m4v|avi)(\?.*)?$/i.test(uri) || uri.includes('/video'))
  );

  const player = useVideoPlayer(
    visible && isVideo && uri
      ? {
          uri,
          headers: getMediaHeaders(uri),
        }
      : null,
    (p) => {
      p.loop = true;
      p.play();
    }
  );

  useEffect(() => {
    if (!player) return;
    if (visible && isVideo) {
      player.play();
    } else {
      player.pause();
    }
  }, [player, visible, isVideo]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <Pressable
          onPress={onClose}
          style={styles.closeButton}
          hitSlop={12}
          accessibilityLabel="Đóng phương tiện"
        >
          <X size={26} color="#FFFFFF" />
        </Pressable>

        {isVideo && player ? (
          <VideoView
            player={player}
            contentFit="contain"
            style={styles.fullImage}
            nativeControls
          />
        ) : (
          <Image
            source={{
              uri,
              headers: getMediaHeaders(uri),
            }}
            style={styles.fullImage}
            contentFit="contain"
            transition={200}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000FA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
});
