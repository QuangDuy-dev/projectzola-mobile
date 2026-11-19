import { useCallback, useEffect, useRef, useState } from 'react';
import { callService } from '../services/api/services';
import { chatHubClient } from '../services/signalr/chatHubClient';
import { useAuthStore } from '../stores/authStore';
import type {
  CallIceCandidateDto,
  CallLogPayload,
  CallOfferDto,
  CallSessionDto,
  CallType,
} from '../types';

export type CallLifecycleState =
  | 'IDLE'
  | 'CALLING_OUTGOING'
  | 'RINGING_INCOMING'
  | 'CONNECTING'
  | 'CONNECTED'
  | 'ENDED';

export interface RtcIceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export interface RtcConfiguration {
  iceServers: RtcIceServerConfig[];
  iceCandidatePoolSize?: number;
  bundlePolicy?: 'balanced' | 'max-compat' | 'max-bundle';
  rtcpMuxPolicy?: 'negotiate' | 'require';
}

export interface RtcIceCandidateInit {
  candidate?: string;
  sdpMid?: string | null;
  sdpMLineIndex?: number | null;
}

export interface RtcMediaTrack {
  id: string;
  enabled: boolean;
  stop: () => void;
}

export interface RtcMediaStream {
  getTracks: () => RtcMediaTrack[];
  getAudioTracks: () => RtcMediaTrack[];
  getVideoTracks: () => RtcMediaTrack[];
  addTrack?: (track: RtcMediaTrack) => void;
}

export interface RtcPeerConnectionLike {
  remoteDescription: unknown;
  connectionState: string;
  ontrack: ((event: { streams?: RtcMediaStream[]; track?: RtcMediaTrack }) => void) | null;
  onicecandidate: ((event: { candidate?: { candidate: string; sdpMid?: string | null; sdpMLineIndex?: number | null } | null }) => void) | null;
  onconnectionstatechange: (() => void) | null;
  addTrack: (track: RtcMediaTrack, stream: RtcMediaStream) => void;
  createOffer: (options?: { offerToReceiveAudio?: boolean; offerToReceiveVideo?: boolean }) => Promise<{ sdp?: string }>;
  createAnswer: () => Promise<{ sdp?: string }>;
  setLocalDescription: (desc: unknown) => Promise<void>;
  setRemoteDescription: (desc: unknown) => Promise<void>;
  addIceCandidate: (candidate: unknown) => Promise<void>;
  close: () => void;
}

export interface WebRtcAdapter {
  getUserMedia: (constraints: Record<string, unknown>) => Promise<RtcMediaStream>;
  createPeerConnection: (config: RtcConfiguration) => RtcPeerConnectionLike;
  createSessionDescription: (init: { type: string; sdp: string }) => unknown;
  createIceCandidate: (init: RtcIceCandidateInit) => unknown;
  createMediaStream: (tracks?: RtcMediaTrack[]) => RtcMediaStream;
}

export const CALL_NO_ANSWER_TIMEOUT_MS = 45_000;

export const RTC_CONFIGURATION: RtcConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
  iceCandidatePoolSize: 10,
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require',
};

/**
 * Fetches dynamic short-lived TURN/STUN credentials from Backend (/api/calls/ice-servers).
 * Falls back cleanly to default STUN servers if unconfigured or offline.
 */
export async function getDynamicRtcConfiguration(
  fetchIceServers: () => Promise<{ iceServers: RtcIceServerConfig[]; hasTurn: boolean }> = callService.getIceServers
): Promise<RtcConfiguration> {
  try {
    const data = await fetchIceServers();
    if (data?.iceServers && data.iceServers.length > 0) {
      return {
        ...RTC_CONFIGURATION,
        iceServers: data.iceServers,
      };
    }
  } catch (err) {
    console.warn('Could not fetch dynamic ICE servers from backend, using fallback STUN:', err);
  }
  return RTC_CONFIGURATION;
}

/**
 * Safely parses CallLog message content JSON, returning null for plain-text fallback.
 */
export function parseCallLogPayload(content?: string | null): CallLogPayload | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content) as Partial<CallLogPayload>;
    if (parsed && typeof parsed === 'object' && typeof parsed.callSessionId === 'string') {
      return parsed as CallLogPayload;
    }
  } catch {
    // Plain text fallback
  }
  return null;
}

/**
 * Detects missed, rejected, busy, or failed call statuses/texts.
 */
export function isMissedOrRejectedCall(status?: string, text?: string): boolean {
  const s = (status || '').trim();
  const t = (text || '').toLowerCase();
  return (
    s === 'Missed' ||
    s === 'Rejected' ||
    s === 'Busy' ||
    s === 'Failed' ||
    t.includes('nhỡ') ||
    t.includes('từ chối') ||
    t.includes('bận')
  );
}

function getDefaultWebRtcAdapter(): WebRtcAdapter {
  // Lazy-require react-native-webrtc so Node/Vitest unit tests can import this module without NativeModules errors
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const webrtc = require('react-native-webrtc');
  return {
    getUserMedia: (constraints) => webrtc.mediaDevices.getUserMedia(constraints),
    createPeerConnection: (config) => new webrtc.RTCPeerConnection(config),
    createSessionDescription: (init) => new webrtc.RTCSessionDescription(init),
    createIceCandidate: (init) => new webrtc.RTCIceCandidate(init),
    createMediaStream: (tracks) => new webrtc.MediaStream(tracks),
  };
}

export interface CallPartnerInfo {
  userId: string;
  displayName: string;
  avatarUrl?: string | null;
}

export interface UseCallSignalingOptions {
  adapter?: WebRtcAdapter;
  acceptDelayMs?: number;
  endTransitionDelayMs?: number;
  noAnswerTimeoutMs?: number;
}

export interface UseCallSignalingReturn {
  callState: CallLifecycleState;
  activeSession: CallSessionDto | null;
  callType: CallType;
  durationSeconds: number;
  isMinimized: boolean;
  partnerInfo: CallPartnerInfo;
  localStream: RtcMediaStream | null;
  remoteStream: RtcMediaStream | null;
  isMuted: boolean;
  isVideoOff: boolean;
  startCall: (
    conversationId: string,
    calleeId: string,
    calleeName: string,
    calleeAvatar?: string | null,
    type?: CallType
  ) => Promise<void>;
  acceptCall: () => Promise<void>;
  rejectCall: () => Promise<void>;
  endCall: (reason?: string) => Promise<void>;
  toggleMute: () => boolean;
  toggleVideo: () => boolean;
  switchCamera: () => void;
  toggleMinimize: () => void;
  setIsMinimized: (minimized: boolean) => void;
}

export function useCallSignaling(options?: UseCallSignalingOptions): UseCallSignalingReturn {
  const currentUser = useAuthStore((s) => s.user);
  const adapterRef = useRef<WebRtcAdapter | null>(options?.adapter ?? null);

  const getAdapter = useCallback((): WebRtcAdapter => {
    if (!adapterRef.current) {
      adapterRef.current = getDefaultWebRtcAdapter();
    }
    return adapterRef.current;
  }, []);

  const acceptDelayMs = options?.acceptDelayMs ?? 80;
  const endTransitionDelayMs = options?.endTransitionDelayMs ?? 1200;
  const noAnswerTimeoutMs = options?.noAnswerTimeoutMs ?? CALL_NO_ANSWER_TIMEOUT_MS;

  const [callState, setCallState] = useState<CallLifecycleState>('IDLE');
  const [activeSession, setActiveSession] = useState<CallSessionDto | null>(null);
  const [callType, setCallType] = useState<CallType>('Voice');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isMinimized, setIsMinimized] = useState(false);
  const [partnerInfo, setPartnerInfo] = useState<CallPartnerInfo>({
    userId: '',
    displayName: '',
  });
  const [localStream, setLocalStream] = useState<RtcMediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<RtcMediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);

  const pcRef = useRef<RtcPeerConnectionLike | null>(null);
  const localStreamRef = useRef<RtcMediaStream | null>(null);
  const queuedIceCandidatesRef = useRef<RtcIceCandidateInit[]>([]);
  const pendingRemoteOfferRef = useRef<string | null>(null);
  const activeSessionRef = useRef<CallSessionDto | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endedResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const cleanupWebRTC = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    queuedIceCandidatesRef.current = [];
    pendingRemoteOfferRef.current = null;
    setLocalStream(null);
    setRemoteStream(null);
    setIsMuted(false);
    setIsVideoOff(false);
  }, []);

  const resetCallTimersAndMedia = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (endedResetTimerRef.current) {
      clearTimeout(endedResetTimerRef.current);
      endedResetTimerRef.current = null;
    }
    cleanupWebRTC();
    setDurationSeconds(0);
    setIsMinimized(false);
  }, [cleanupWebRTC]);

  const scheduleIdleTransition = useCallback(
    (delay = endTransitionDelayMs) => {
      if (endedResetTimerRef.current) {
        clearTimeout(endedResetTimerRef.current);
      }
      endedResetTimerRef.current = setTimeout(() => {
        setCallState('IDLE');
        setActiveSession(null);
        activeSessionRef.current = null;
        endedResetTimerRef.current = null;
      }, delay);
    },
    [endTransitionDelayMs]
  );

  const startLocalMedia = useCallback(
    async (type: CallType): Promise<RtcMediaStream> => {
      const adapter = getAdapter();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }

      const hasVideo = type === 'Video';
      const constraints = {
        audio: true,
        video: hasVideo
          ? {
              facingMode: 'user',
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            }
          : false,
      };

      try {
        const stream = await adapter.getUserMedia(constraints);
        stream.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
        localStreamRef.current = stream;
        setLocalStream(stream);
        setIsMuted(false);
        setIsVideoOff(!hasVideo);
        return stream;
      } catch (err) {
        console.warn('Failed to get user media with full constraints, falling back to audio-only:', err);
        const audioOnlyStream = await adapter.getUserMedia({ audio: true, video: false });
        audioOnlyStream.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
        localStreamRef.current = audioOnlyStream;
        setLocalStream(audioOnlyStream);
        setIsMuted(false);
        setIsVideoOff(true);
        return audioOnlyStream;
      }
    },
    [getAdapter]
  );

  const initPeerConnection = useCallback(
    (
      onIceCandidate: (candidate: {
        candidate: string;
        sdpMid?: string | null;
        sdpMLineIndex?: number | null;
      }) => void,
      onConnectionStateChange?: (state: string) => void,
      rtcConfig?: RtcConfiguration
    ): RtcPeerConnectionLike => {
      const adapter = getAdapter();
      if (pcRef.current) {
        pcRef.current.close();
      }

      const pc = adapter.createPeerConnection(rtcConfig || RTC_CONFIGURATION);
      pcRef.current = pc;

      const fallbackRemote = adapter.createMediaStream();

      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          setRemoteStream(event.streams[0]);
          return;
        }
        if (
          event.track &&
          fallbackRemote.addTrack &&
          !fallbackRemote.getTracks().some((t) => t.id === event.track!.id)
        ) {
          fallbackRemote.addTrack(event.track);
        }
        setRemoteStream(adapter.createMediaStream(fallbackRemote.getTracks()));
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          onIceCandidate(event.candidate);
        }
      };

      pc.onconnectionstatechange = () => {
        onConnectionStateChange?.(pc.connectionState);
      };

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      return pc;
    },
    [getAdapter]
  );

  const flushQueuedIceCandidates = useCallback(
    async (pc: RtcPeerConnectionLike) => {
      const adapter = getAdapter();
      while (queuedIceCandidatesRef.current.length > 0) {
        const candidate = queuedIceCandidatesRef.current.shift()!;
        await pc.addIceCandidate(adapter.createIceCandidate(candidate)).catch((e) => {
          console.warn('Failed to add queued ICE candidate:', e);
        });
      }
    },
    [getAdapter]
  );

  const createOffer = useCallback(async (hasVideo = false): Promise<string> => {
    if (!pcRef.current) throw new Error('PeerConnection not initialized');
    const offer = await pcRef.current.createOffer({
      offerToReceiveAudio: true,
      offerToReceiveVideo: hasVideo,
    });
    await pcRef.current.setLocalDescription(offer);
    return offer.sdp || '';
  }, []);

  const createAnswer = useCallback(
    async (remoteOfferSdp: string): Promise<string> => {
      if (!pcRef.current) throw new Error('PeerConnection not initialized');
      const adapter = getAdapter();
      await pcRef.current.setRemoteDescription(
        adapter.createSessionDescription({
          type: 'offer',
          sdp: remoteOfferSdp,
        })
      );

      await flushQueuedIceCandidates(pcRef.current);

      const answer = await pcRef.current.createAnswer();
      await pcRef.current.setLocalDescription(answer);
      return answer.sdp || '';
    },
    [flushQueuedIceCandidates, getAdapter]
  );

  const setRemoteAnswer = useCallback(
    async (remoteAnswerSdp: string): Promise<void> => {
      if (!pcRef.current) throw new Error('PeerConnection not initialized');
      const adapter = getAdapter();
      await pcRef.current.setRemoteDescription(
        adapter.createSessionDescription({
          type: 'answer',
          sdp: remoteAnswerSdp,
        })
      );

      await flushQueuedIceCandidates(pcRef.current);
    },
    [flushQueuedIceCandidates, getAdapter]
  );

  const addIceCandidate = useCallback(
    async (candidate: RtcIceCandidateInit): Promise<void> => {
      if (!pcRef.current || !pcRef.current.remoteDescription) {
        queuedIceCandidatesRef.current.push(candidate);
        return;
      }
      const adapter = getAdapter();
      try {
        await pcRef.current.addIceCandidate(adapter.createIceCandidate(candidate));
      } catch (err) {
        console.warn('Error adding ICE candidate:', err);
      }
    },
    [getAdapter]
  );

  const endCall = useCallback(
    async (reason = 'UserHangup') => {
      const sessionId = activeSessionRef.current?.id;
      resetCallTimersAndMedia();
      setCallState('ENDED');

      if (sessionId) {
        try {
          await chatHubClient.endCall(sessionId, reason);
        } catch (e) {
          console.warn('Error ending call on server:', e);
        }
      }

      scheduleIdleTransition();
    },
    [resetCallTimersAndMedia, scheduleIdleTransition]
  );

  const rejectCall = useCallback(async () => {
    const sessionId = activeSessionRef.current?.id;
    resetCallTimersAndMedia();
    setCallState('ENDED');

    if (sessionId) {
      try {
        await chatHubClient.rejectCall(sessionId);
      } catch (e) {
        console.warn('Error rejecting call on server:', e);
      }
    }

    scheduleIdleTransition(1000);
  }, [resetCallTimersAndMedia, scheduleIdleTransition]);

  const acceptCall = useCallback(async () => {
    const session = activeSessionRef.current;
    if (!session) return;
    setCallState('CONNECTING');

    try {
      // Allow Android audio session to release ringtone before AEC/VoIP mode engages
      if (acceptDelayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, acceptDelayMs));
      }

      const [, rtcConfig] = await Promise.all([
        startLocalMedia(callType),
        getDynamicRtcConfiguration(),
      ]);

      initPeerConnection(
        (candidate) => {
          void chatHubClient.sendRtcIceCandidate({
            callSessionId: session.id,
            candidate: candidate.candidate,
            sdpMid: candidate.sdpMid,
            sdpMLineIndex: candidate.sdpMLineIndex,
          });
        },
        (connectionState) => {
          if (connectionState === 'connected') {
            setCallState('CONNECTED');
          } else if (connectionState === 'failed') {
            void endCall('ConnectionLost');
          }
        },
        rtcConfig
      );

      await chatHubClient.acceptCall(session.id);

      if (pendingRemoteOfferRef.current) {
        const answerSdp = await createAnswer(pendingRemoteOfferRef.current);
        pendingRemoteOfferRef.current = null;
        await chatHubClient.sendRtcAnswer({
          callSessionId: session.id,
          sdpAnswer: answerSdp,
        });
      }
    } catch (err) {
      console.error('Failed to accept call:', err);
      await endCall('MediaError');
    }
  }, [acceptDelayMs, callType, createAnswer, endCall, initPeerConnection, startLocalMedia]);

  const startCall = useCallback(
    async (
      conversationId: string,
      calleeId: string,
      calleeName: string,
      calleeAvatar?: string | null,
      type: CallType = 'Voice'
    ) => {
      resetCallTimersAndMedia();
      setCallType(type);
      setPartnerInfo({
        userId: calleeId,
        displayName: calleeName,
        avatarUrl: calleeAvatar,
      });
      setCallState('CALLING_OUTGOING');

      try {
        await startLocalMedia(type);

        const session = await chatHubClient.startCall({
          conversationId,
          calleeId,
          type: type === 'Video' ? 1 : 0,
        });

        setActiveSession(session);
        activeSessionRef.current = session;

        if (session.status === 'Busy' || (session.status as unknown as number) === 5) {
          resetCallTimersAndMedia();
          setCallState('ENDED');
          scheduleIdleTransition(1500);
          return;
        }

        // Outgoing call 45s no-answer timeout
        timeoutRef.current = setTimeout(() => {
          void endCall('NoAnswerTimeout');
        }, noAnswerTimeoutMs);
      } catch (err) {
        console.error('Error starting call:', err);
        resetCallTimersAndMedia();
        setCallState('IDLE');
      }
    },
    [endCall, noAnswerTimeoutMs, resetCallTimersAndMedia, scheduleIdleTransition, startLocalMedia]
  );

  // Duration timer when Connected
  useEffect(() => {
    if (callState === 'CONNECTED') {
      timerRef.current = setInterval(() => {
        setDurationSeconds((sec) => sec + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [callState]);

  // Subscribe to SignalR Call Events
  useEffect(() => {
    const unsubscribe = chatHubClient.subscribe({
      onCallRinging: (session) => {
        if (currentUser && session.calleeId.toLowerCase() === currentUser.id.toLowerCase()) {
          setActiveSession(session);
          activeSessionRef.current = session;
          const type: CallType =
            session.type === 'Video' || (session.type as unknown as number) === 1
              ? 'Video'
              : 'Voice';
          setCallType(type);
          setPartnerInfo({
            userId: session.callerId,
            displayName: session.callerName,
            avatarUrl: session.callerAvatar,
          });
          setCallState('RINGING_INCOMING');
        }
      },

      onCallAccepted: async (session) => {
        if (currentUser && session.callerId.toLowerCase() === currentUser.id.toLowerCase()) {
          setCallState('CONNECTING');
          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
          }

          try {
            const rtcConfig = await getDynamicRtcConfiguration();

            initPeerConnection(
              (candidate) => {
                void chatHubClient.sendRtcIceCandidate({
                  callSessionId: session.id,
                  candidate: candidate.candidate,
                  sdpMid: candidate.sdpMid,
                  sdpMLineIndex: candidate.sdpMLineIndex,
                });
              },
              (connState) => {
                if (connState === 'connected') {
                  setCallState('CONNECTED');
                } else if (connState === 'failed') {
                  void endCall('ConnectionLost');
                }
              },
              rtcConfig
            );

            const isVideoCall =
              session.type === 'Video' || (session.type as unknown as number) === 1;
            const offerSdp = await createOffer(isVideoCall);
            await chatHubClient.sendRtcOffer({
              callSessionId: session.id,
              sdpOffer: offerSdp,
            });
          } catch (err) {
            console.error('Failed to initiate RTC offer after acceptance:', err);
            await endCall('WebRTCInitError');
          }
        }
      },

      onReceiveCallOffer: async (offer: CallOfferDto) => {
        pendingRemoteOfferRef.current = offer.sdpOffer;
        if (!pcRef.current) {
          // Callee hasn't called acceptCall() yet; pendingRemoteOfferRef holds it
          return;
        }
        try {
          const answerSdp = await createAnswer(offer.sdpOffer);
          pendingRemoteOfferRef.current = null;
          await chatHubClient.sendRtcAnswer({
            callSessionId: offer.callSessionId,
            sdpAnswer: answerSdp,
          });
        } catch {
          // Keep pendingRemoteOfferRef if peer connection wasn't ready
        }
      },

      onReceiveCallAnswer: async (answer) => {
        try {
          await setRemoteAnswer(answer.sdpAnswer);
          setCallState('CONNECTED');
        } catch (e) {
          console.warn('Failed to set remote answer:', e);
        }
      },

      onReceiveIceCandidate: async (candidate: CallIceCandidateDto) => {
        await addIceCandidate({
          candidate: candidate.candidate,
          sdpMid: candidate.sdpMid,
          sdpMLineIndex: candidate.sdpMLineIndex,
        });
      },

      onCallBusy: () => {
        resetCallTimersAndMedia();
        setCallState('ENDED');
        scheduleIdleTransition(1500);
      },

      onCallRejected: () => {
        resetCallTimersAndMedia();
        setCallState('ENDED');
        scheduleIdleTransition(1500);
      },

      onCallEnded: () => {
        resetCallTimersAndMedia();
        setCallState('ENDED');
        scheduleIdleTransition(1500);
      },
    });

    return unsubscribe;
  }, [
    addIceCandidate,
    createAnswer,
    createOffer,
    currentUser,
    endCall,
    initPeerConnection,
    resetCallTimersAndMedia,
    scheduleIdleTransition,
    setRemoteAnswer,
  ]);

  const toggleMute = useCallback((): boolean => {
    if (!localStreamRef.current) return false;
    const audioTrack = localStreamRef.current.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      const nextMuted = !audioTrack.enabled;
      setIsMuted(nextMuted);
      return nextMuted;
    }
    return false;
  }, []);

  const toggleVideo = useCallback((): boolean => {
    if (!localStreamRef.current) return false;
    const videoTrack = localStreamRef.current.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      const nextVideoOff = !videoTrack.enabled;
      setIsVideoOff(nextVideoOff);
      return nextVideoOff;
    }
    return false;
  }, []);

  const switchCamera = useCallback(() => {
    if (!localStreamRef.current) return;
    const videoTrack = localStreamRef.current.getVideoTracks()[0] as
      | (RtcMediaTrack & { _switchCamera?: () => void })
      | undefined;
    videoTrack?._switchCamera?.();
  }, []);

  const toggleMinimize = useCallback(() => {
    setIsMinimized((m) => !m);
  }, []);

  return {
    callState,
    activeSession,
    callType,
    durationSeconds,
    isMinimized,
    partnerInfo,
    localStream,
    remoteStream,
    isMuted,
    isVideoOff,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleVideo,
    switchCamera,
    toggleMinimize,
    setIsMinimized,
  };
}
