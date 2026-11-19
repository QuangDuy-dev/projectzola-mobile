import type {
  ConversationDto,
  GroupEventDto,
  MessageDto,
  MessagePinEventDto,
  MessageReactionEventDto,
  PollUpdatedEventDto,
} from '../types';

/**
 * Updates message reactions in-place when a MessageReactionUpdated event is received.
 */
export function applyReactionUpdate(
  messages: MessageDto[],
  eventData: MessageReactionEventDto
): MessageDto[] {
  return messages.map((m) => {
    if (m.id.toLowerCase() === eventData.messageId.toLowerCase()) {
      return {
        ...m,
        reactions: eventData.reactions,
      };
    }
    return m;
  });
}

/**
 * Updates message pin status in-place when MessagePinned or MessageUnpinned is received.
 */
export function applyPinUpdate(
  messages: MessageDto[],
  eventData: MessagePinEventDto
): MessageDto[] {
  return messages.map((m) => {
    if (m.id.toLowerCase() === eventData.messageId.toLowerCase()) {
      return {
        ...m,
        isPinned: eventData.isPinned,
        pinnedById: eventData.pinnedById ?? null,
        pinnedAt: eventData.pinnedAt ?? null,
      };
    }
    return m;
  });
}

/**
 * Updates poll in-place when a PollUpdated event is received.
 */
export function applyPollUpdate(
  messages: MessageDto[],
  eventData: PollUpdatedEventDto
): MessageDto[] {
  return messages.map((m) => {
    const isTargetPoll =
      (eventData.messageId && m.id.toLowerCase() === eventData.messageId.toLowerCase()) ||
      (m.poll && m.poll.id.toLowerCase() === eventData.poll.id.toLowerCase());

    if (isTargetPoll) {
      return {
        ...m,
        poll: eventData.poll,
      };
    }
    return m;
  });
}

/**
 * Updates conversation members when a member is removed.
 */
export function applyGroupMemberRemoved(
  conversation: ConversationDto,
  eventData: GroupEventDto
): ConversationDto {
  if (eventData.conversation) {
    return eventData.conversation;
  }

  const affectedSet = new Set(eventData.affectedUserIds.map((id) => id.toLowerCase()));
  return {
    ...conversation,
    members: conversation.members.filter((m) => !affectedSet.has(m.userId.toLowerCase())),
  };
}

/**
 * Marks conversation as disbanded.
 */
export function applyGroupDisbanded(
  conversation: ConversationDto,
  _eventData?: GroupEventDto
): ConversationDto {
  return {
    ...conversation,
    isDisbanded: true,
  };
}

/**
 * Updates group settings (name, avatar, settings) from GroupUpdated event.
 */
export function applyGroupUpdated(
  conversation: ConversationDto,
  eventData: GroupEventDto
): ConversationDto {
  if (eventData.conversation) {
    return eventData.conversation;
  }
  return conversation;
}

/**
 * Checks if a user is allowed to send messages in a conversation.
 */
export function canUserSendMessage(
  conv: ConversationDto,
  userId?: string
): { canSend: boolean; reason?: 'disbanded' | 'admin_only' } {
  if (conv.isDisbanded) {
    return { canSend: false, reason: 'disbanded' };
  }

  if (conv.type === 'Group' && conv.onlyAdminsCanSend) {
    const member = conv.members.find((m) => m.userId.toLowerCase() === userId?.toLowerCase());
    const role = member?.role || conv.currentUserRole || 'Member';
    const isPrivileged = role === 'Owner' || role === 'Admin';
    if (!isPrivileged) {
      return { canSend: false, reason: 'admin_only' };
    }
  }

  return { canSend: true };
}

/**
 * Backend returns messages in descending order (newest first).
 * Normalize to chronological order (oldest at index 0, newest at end).
 */
export function normalizeDescendingMessages(serverItems: MessageDto[]): MessageDto[] {
  return [...serverItems].reverse();
}

/**
 * Appends a new/realtime message while deduplicating by both id and clientMessageId (case-insensitive).
 * If an optimistic message with matching clientMessageId exists, replaces it in place.
 */
export function appendMessageDeduplicated(
  currentItems: MessageDto[],
  newMsg: MessageDto
): MessageDto[] {
  const newIdLower = newMsg.id.toLowerCase();
  const newClientIdLower = newMsg.clientMessageId?.toLowerCase();

  const existingById = currentItems.some((m) => m.id.toLowerCase() === newIdLower);
  if (existingById) {
    return currentItems;
  }

  if (newClientIdLower) {
    const optimisticIdx = currentItems.findIndex(
      (m) =>
        m.clientMessageId?.toLowerCase() === newClientIdLower ||
        m.id.toLowerCase() === newClientIdLower
    );
    if (optimisticIdx !== -1) {
      const next = [...currentItems];
      next[optimisticIdx] = newMsg;
      return next;
    }
  }

  return [...currentItems, newMsg];
}

/**
 * Reverses a descending page of older messages and prepends non-duplicate items.
 */
export function prependOlderMessagesDeduplicated(
  currentItems: MessageDto[],
  olderServerItems: MessageDto[]
): MessageDto[] {
  const olderChronological = [...olderServerItems].reverse();
  const existingIds = new Set(currentItems.map((m) => m.id.toLowerCase()));
  const filteredOlder = olderChronological.filter((m) => !existingIds.has(m.id.toLowerCase()));
  return [...filteredOlder, ...currentItems];
}

/**
 * Updates an edited message in place without altering order (case-insensitive ID match).
 */
export function updateMessageInPlace(
  currentItems: MessageDto[],
  updated: MessageDto
): MessageDto[] {
  const targetId = updated.id.toLowerCase();
  return currentItems.map((m) => (m.id.toLowerCase() === targetId ? updated : m));
}

/**
 * Marks a message as revoked/deleted in place (case-insensitive ID match).
 */
export function deleteMessageInPlace(
  currentItems: MessageDto[],
  deletedMessageId: string
): MessageDto[] {
  const targetId = deletedMessageId.toLowerCase();
  return currentItems.map((m) =>
    m.id.toLowerCase() === targetId
      ? { ...m, isDeleted: true, content: 'Tin nhắn đã bị thu hồi' }
      : m
  );
}

/**
 * Calculates poll option percentages with 0-total-votes guard.
 */
export function calculatePollPercentages<T extends { id: string; voteCount: number }>(
  options: T[]
): { id: string; percent: number }[] {
  const total = options.reduce((sum, o) => sum + o.voteCount, 0);
  return options.map((o) => ({
    id: o.id,
    percent: total > 0 ? Math.round((o.voteCount / total) * 100) : 0,
  }));
}

export function togglePollSingleChoice(
  currentSelectedId: string | null,
  clickedId: string
): string[] {
  if (currentSelectedId === clickedId) {
    return [];
  }
  return [clickedId];
}

export function togglePollMultipleChoice(
  currentSelectedIds: string[],
  clickedId: string
): string[] {
  if (currentSelectedIds.includes(clickedId)) {
    return currentSelectedIds.filter((id) => id !== clickedId);
  }
  return [...currentSelectedIds, clickedId];
}
