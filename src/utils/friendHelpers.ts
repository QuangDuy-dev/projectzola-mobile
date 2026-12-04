import { friendsService } from '@/services/api/services';
import type { FriendshipStatus } from '@/types';

export interface FriendTransitionResult {
  friendshipStatus: FriendshipStatus;
  friendRequestId: string | null;
  isFriend: boolean;
}

export function getFriendButtonLabel(status?: FriendshipStatus | string | null): string {
  switch (status) {
    case 'Accepted':
      return 'Bạn bè';
    case 'PendingSent':
      return 'Đã gửi lời mời';
    case 'PendingReceived':
      return 'Chấp nhận';
    default:
      return 'Kết bạn';
  }
}

export async function performFriendAction(params: {
  targetUserId: string;
  currentStatus?: FriendshipStatus | string | null;
  friendRequestId?: string | null;
}): Promise<FriendTransitionResult> {
  const { targetUserId, currentStatus, friendRequestId } = params;

  if (currentStatus === 'PendingSent') {
    await friendsService.cancelRequest(targetUserId);
    return {
      friendshipStatus: 'None',
      friendRequestId: null,
      isFriend: false,
    };
  }

  if (currentStatus === 'PendingReceived') {
    if (friendRequestId) {
      await friendsService.acceptRequest(friendRequestId);
    } else {
      await friendsService.sendRequest(targetUserId);
    }
    return {
      friendshipStatus: 'Accepted',
      friendRequestId: null,
      isFriend: true,
    };
  }

  if (currentStatus === 'Accepted') {
    await friendsService.unfriend(targetUserId);
    return {
      friendshipStatus: 'None',
      friendRequestId: null,
      isFriend: false,
    };
  }

  const res = await friendsService.sendRequest(targetUserId);
  if (res?.status === 'Accepted' || res?.friendshipStatus === 'Accepted') {
    return {
      friendshipStatus: 'Accepted',
      friendRequestId: null,
      isFriend: true,
    };
  }

  return {
    friendshipStatus: 'PendingSent',
    friendRequestId: res?.id ?? null,
    isFriend: false,
  };
}
