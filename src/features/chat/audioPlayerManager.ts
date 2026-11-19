import { type AudioPlayer } from 'expo-audio';

type AudioStopListener = () => void;

class AudioPlayerManager {
  private currentPlayer: AudioPlayer | null = null;
  private currentUri: string | null = null;
  private stopListeners: Set<AudioStopListener> = new Set();

  public registerStopListener(listener: AudioStopListener): () => void {
    this.stopListeners.add(listener);
    return () => {
      this.stopListeners.delete(listener);
    };
  }

  public async playSound(
    player: AudioPlayer,
    uri: string,
    onStop?: AudioStopListener
  ): Promise<void> {
    if (this.currentPlayer && this.currentPlayer !== player) {
      this.stopListeners.forEach((fn) => {
        try {
          fn();
        } catch {
          // Ignore listener error
        }
      });
      try {
        this.currentPlayer.pause();
      } catch {
        // Ignore pause error
      }
    }

    this.currentPlayer = player;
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

    if (this.currentPlayer) {
      try {
        this.currentPlayer.pause();
      } catch {
        // Ignore pause error
      }
      this.currentPlayer = null;
      this.currentUri = null;
    }
  }

  public getCurrentUri(): string | null {
    return this.currentUri;
  }
}

export const audioPlayerManager = new AudioPlayerManager();
