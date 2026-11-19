import { Audio } from 'expo-av';

type AudioStopListener = () => void;

class AudioPlayerManager {
  private currentSound: Audio.Sound | null = null;
  private currentUri: string | null = null;
  private stopListeners: Set<AudioStopListener> = new Set();

  public registerStopListener(listener: AudioStopListener): () => void {
    this.stopListeners.add(listener);
    return () => {
      this.stopListeners.delete(listener);
    };
  }

  public async playSound(
    sound: Audio.Sound,
    uri: string,
    onStop?: AudioStopListener
  ): Promise<void> {
    if (this.currentSound && this.currentSound !== sound) {
      this.stopListeners.forEach((fn) => {
        try {
          fn();
        } catch {
          // Ignore listener error
        }
      });
      try {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
      } catch {
        // Ignore unload error
      }
    }

    this.currentSound = sound;
    this.currentUri = uri;
    if (onStop) {
      this.stopListeners.add(onStop);
    }
  }

  public async stopAll(): Promise<void> {
    this.stopListeners.forEach((fn) => {
      try {
        fn();
      } catch {
        // Ignore listener error
      }
    });

    if (this.currentSound) {
      try {
        await this.currentSound.stopAsync();
        await this.currentSound.unloadAsync();
      } catch {
        // Ignore unload error
      }
      this.currentSound = null;
      this.currentUri = null;
    }
  }

  public getCurrentUri(): string | null {
    return this.currentUri;
  }
}

export const audioPlayerManager = new AudioPlayerManager();
