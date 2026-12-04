import { afterEach, describe, expect, it } from 'vitest';
import { AxiosHeaders, type InternalAxiosRequestConfig } from 'axios';
import { apiClient } from '../services/api/apiClient';
import { authService, autoReplyService, friendsService } from '../services/api/services';
import { getFriendButtonLabel, performFriendAction } from '../utils/friendHelpers';
import type { AutoReplySettings } from '../types';

function okResponse<T>(config: InternalAxiosRequestConfig, data: T) {
  return {
    status: 200,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config,
    data: { success: true, message: 'OK', data },
  };
}

describe('Friends, Email Login & Auto-Reply API Alignment', () => {
  const originalAdapter = apiClient.defaults.adapter;

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter;
  });

  it('sends username and identifier on login', async () => {
    let capturedUrl = '';
    let capturedBody: Record<string, unknown> | null = null;

    apiClient.defaults.adapter = async (config) => {
      capturedUrl = config.url ?? '';
      capturedBody =
        typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
      return okResponse(config, {
        accessToken: 'tok',
        expiration: '2026-12-04T00:00:00Z',
        user: {
          id: 'u1',
          username: 'alice',
          email: 'alice@example.com',
          displayName: 'Alice',
          role: 'User',
        },
      });
    };

    await authService.login({
      username: 'alice@example.com',
      identifier: 'alice@example.com',
      password: 'Password123!',
    });

    expect(capturedUrl).toBe('/api/auth/login');
    expect(capturedBody).toEqual({
      username: 'alice@example.com',
      identifier: 'alice@example.com',
      password: 'Password123!',
    });
  });

  it('calls correct friend endpoints and maps friend button transitions', async () => {
    const calls: { method: string; url: string }[] = [];

    apiClient.defaults.adapter = async (config) => {
      const method = (config.method || 'GET').toUpperCase();
      const url = config.url ?? '';
      calls.push({ method, url });

      if (method === 'POST' && url === '/api/friends/request/user-2') {
        return okResponse(config, {
          id: 'freq-1',
          requesterId: 'user-1',
          addresseeId: 'user-2',
          status: 'Pending',
          friendshipStatus: 'PendingSent',
          createdAt: '2026-12-03T10:00:00Z',
        });
      }

      if (method === 'POST' && url === '/api/friends/request/user-3') {
        return okResponse(config, {
          id: 'freq-3',
          requesterId: 'user-3',
          addresseeId: 'user-1',
          status: 'Accepted',
          friendshipStatus: 'Accepted',
          createdAt: '2026-12-03T10:00:00Z',
        });
      }

      if (method === 'POST' && url === '/api/friends/requests/freq-2/accept') {
        return okResponse(config, {
          id: 'freq-2',
          requesterId: 'user-4',
          addresseeId: 'user-1',
          status: 'Accepted',
          friendshipStatus: 'Accepted',
          createdAt: '2026-12-03T10:00:00Z',
        });
      }

      return okResponse(config, {
        items: [],
        page: 1,
        pageSize: 20,
        totalCount: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    };

    expect(getFriendButtonLabel('None')).toBe('Kết bạn');
    expect(getFriendButtonLabel('PendingSent')).toBe('Đã gửi lời mời');
    expect(getFriendButtonLabel('PendingReceived')).toBe('Chấp nhận');
    expect(getFriendButtonLabel('Accepted')).toBe('Bạn bè');

    const sent = await performFriendAction({
      targetUserId: 'user-2',
      currentStatus: 'None',
    });
    expect(sent).toEqual({
      friendshipStatus: 'PendingSent',
      friendRequestId: 'freq-1',
      isFriend: false,
    });

    const autoAccepted = await performFriendAction({
      targetUserId: 'user-3',
      currentStatus: 'None',
    });
    expect(autoAccepted).toEqual({
      friendshipStatus: 'Accepted',
      friendRequestId: null,
      isFriend: true,
    });

    const cancelled = await performFriendAction({
      targetUserId: 'user-2',
      currentStatus: 'PendingSent',
    });
    expect(cancelled).toEqual({
      friendshipStatus: 'None',
      friendRequestId: null,
      isFriend: false,
    });

    const accepted = await performFriendAction({
      targetUserId: 'user-4',
      currentStatus: 'PendingReceived',
      friendRequestId: 'freq-2',
    });
    expect(accepted).toEqual({
      friendshipStatus: 'Accepted',
      friendRequestId: null,
      isFriend: true,
    });

    const unfriended = await performFriendAction({
      targetUserId: 'user-4',
      currentStatus: 'Accepted',
    });
    expect(unfriended).toEqual({
      friendshipStatus: 'None',
      friendRequestId: null,
      isFriend: false,
    });

    await friendsService.rejectRequest('freq-9');
    await friendsService.getFriends({ page: 1, pageSize: 20 });
    await friendsService.getIncomingRequests({ page: 1, pageSize: 20 });
    await friendsService.getOutgoingRequests({ page: 1, pageSize: 20 });

    expect(calls).toEqual([
      { method: 'POST', url: '/api/friends/request/user-2' },
      { method: 'POST', url: '/api/friends/request/user-3' },
      { method: 'DELETE', url: '/api/friends/request/user-2' },
      { method: 'POST', url: '/api/friends/requests/freq-2/accept' },
      { method: 'DELETE', url: '/api/friends/user-4' },
      { method: 'POST', url: '/api/friends/requests/freq-9/reject' },
      { method: 'GET', url: '/api/friends' },
      { method: 'GET', url: '/api/friends/requests/incoming' },
      { method: 'GET', url: '/api/friends/requests/outgoing' },
    ]);
  });

  it('gets and updates auto-reply settings at /api/users/me/auto-reply', async () => {
    const payload: AutoReplySettings = {
      enableFirstMessageReply: true,
      firstMessageContent: 'Xin chào!',
      enableOfflineReply: true,
      offlineMessageContent: 'Đang bận',
      offlineCooldownMinutes: 30,
      audience: 'StrangersOnly',
    };

    const requests: { method: string; url: string; body?: unknown }[] = [];

    apiClient.defaults.adapter = async (config) => {
      const method = (config.method || 'GET').toUpperCase();
      const url = config.url ?? '';
      const body =
        typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
      requests.push({ method, url, body });
      return okResponse(config, payload);
    };

    const fetched = await autoReplyService.getSettings();
    const updated = await autoReplyService.updateSettings(payload);

    expect(fetched).toEqual(payload);
    expect(updated).toEqual(payload);
    expect(requests).toEqual([
      { method: 'GET', url: '/api/users/me/auto-reply', body: undefined },
      { method: 'PUT', url: '/api/users/me/auto-reply', body: payload },
    ]);
  });
});
