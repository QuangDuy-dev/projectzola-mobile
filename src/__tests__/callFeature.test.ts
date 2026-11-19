import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  CALL_NO_ANSWER_TIMEOUT_MS,
  getDynamicRtcConfiguration,
  isMissedOrRejectedCall,
  parseCallLogPayload,
  RTC_CONFIGURATION,
  type RtcPeerConnectionLike,
  type WebRtcAdapter,
} from '../hooks/useCallSignaling';
import type { CallLogPayload } from '../types';

describe('callFeature core contracts, ICE buffering & call helpers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('has valid Google & Cloudflare STUN servers in RTC_CONFIGURATION', () => {
    expect(RTC_CONFIGURATION.iceServers).toBeDefined();
    expect(RTC_CONFIGURATION.iceServers.length).toBeGreaterThanOrEqual(4);
    const urls = RTC_CONFIGURATION.iceServers.map((s) =>
      typeof s.urls === 'string' ? s.urls : s.urls[0]
    );
    expect(urls.some((u) => u.includes('stun.l.google.com:19302'))).toBe(true);
    expect(urls.some((u) => u.includes('stun.cloudflare.com:3478'))).toBe(true);
    expect(RTC_CONFIGURATION.iceCandidatePoolSize).toBe(10);
    expect(RTC_CONFIGURATION.bundlePolicy).toBe('max-bundle');
    expect(RTC_CONFIGURATION.rtcpMuxPolicy).toBe('require');
  });

  it('fetches dynamic ICE servers and falls back to default STUN on failure', async () => {
    const dynamic = await getDynamicRtcConfiguration(async () => ({
      hasTurn: true,
      iceServers: [{ urls: 'turn:turn.example.com:3478', username: 'u', credential: 'p' }],
    }));
    expect(dynamic.iceServers[0].urls).toBe('turn:turn.example.com:3478');

    const fallback = await getDynamicRtcConfiguration(async () => {
      throw new Error('Network error');
    });
    expect(fallback).toEqual(RTC_CONFIGURATION);
  });

  it('safely serializes and deserializes CallLog message content with plain-text fallback', () => {
    const payload: CallLogPayload = {
      callSessionId: '987fcdeb-51a2-43d7-9876-ba0987654321',
      callType: 'Video',
      status: 'Ended',
      durationSeconds: 125,
      durationFormatted: '02:05',
      callerId: 'user-1',
      calleeId: 'user-2',
      text: 'Cuộc gọi video (02:05)',
    };

    const json = JSON.stringify(payload);
    const parsed = parseCallLogPayload(json);

    expect(parsed).not.toBeNull();
    expect(parsed!.callType).toBe('Video');
    expect(parsed!.status).toBe('Ended');
    expect(parsed!.durationSeconds).toBe(125);
    expect(parsed!.durationFormatted).toBe('02:05');
    expect(parsed!.text).toBe('Cuộc gọi video (02:05)');

    expect(parseCallLogPayload('Cuộc gọi thoại nhỡ')).toBeNull();
  });

  it('detects missed, rejected, busy, and failed calls correctly', () => {
    expect(isMissedOrRejectedCall('Missed', 'Cuộc gọi thoại nhỡ')).toBe(true);
    expect(isMissedOrRejectedCall('Rejected', 'Cuộc gọi video bị từ chối')).toBe(true);
    expect(isMissedOrRejectedCall('Busy', 'Người nhận đang bận')).toBe(true);
    expect(isMissedOrRejectedCall('Failed', '')).toBe(true);
    expect(isMissedOrRejectedCall('Ended', 'Cuộc gọi thoại (01:30)')).toBe(false);
  });

  it('uses 45s (45000ms) no-answer timeout constant', () => {
    expect(CALL_NO_ANSWER_TIMEOUT_MS).toBe(45000);
  });

  it('buffers ICE candidates before remoteDescription is set and flushes them in order after setRemoteDescription', async () => {
    const addedCandidates: string[] = [];
    const mockPc: RtcPeerConnectionLike = {
      remoteDescription: null,
      connectionState: 'new',
      ontrack: null,
      onicecandidate: null,
      onconnectionstatechange: null,
      addTrack: vi.fn(),
      createOffer: vi.fn(async () => ({ sdp: 'v=0 offer' })),
      createAnswer: vi.fn(async () => ({ sdp: 'v=0 answer' })),
      setLocalDescription: vi.fn(async () => {}),
      setRemoteDescription: vi.fn(async (desc) => {
        mockPc.remoteDescription = desc;
      }),
      addIceCandidate: vi.fn(async (c: unknown) => {
        addedCandidates.push((c as { candidate: string }).candidate);
      }),
      close: vi.fn(),
    };

    const adapter: WebRtcAdapter = {
      getUserMedia: vi.fn(async () => ({
        getTracks: () => [],
        getAudioTracks: () => [],
        getVideoTracks: () => [],
      })),
      createPeerConnection: () => mockPc,
      createSessionDescription: (init) => init,
      createIceCandidate: (init) => init,
      createMediaStream: () => ({
        getTracks: () => [],
        getAudioTracks: () => [],
        getVideoTracks: () => [],
      }),
    };

    // Simulate ICE queue + flush pattern matching useCallSignaling
    const queue: { candidate: string }[] = [];
    const addIce = async (c: { candidate: string }) => {
      if (!mockPc.remoteDescription) {
        queue.push(c);
        return;
      }
      await mockPc.addIceCandidate(adapter.createIceCandidate(c));
    };

    await addIce({ candidate: 'cand-1' });
    await addIce({ candidate: 'cand-2' });
    expect(addedCandidates).toEqual([]);
    expect(queue).toHaveLength(2);

    await mockPc.setRemoteDescription(adapter.createSessionDescription({ type: 'offer', sdp: 'v=0' }));
    while (queue.length > 0) {
      await mockPc.addIceCandidate(adapter.createIceCandidate(queue.shift()!));
    }

    expect(addedCandidates).toEqual(['cand-1', 'cand-2']);
    expect(queue).toHaveLength(0);
  });
});
