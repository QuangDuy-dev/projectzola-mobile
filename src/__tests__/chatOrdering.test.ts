import { describe, it, expect } from 'vitest';
import type { MessageDto } from '../types';
import {
  appendMessageDeduplicated,
  deleteMessageInPlace,
  normalizeDescendingMessages,
  prependOlderMessagesDeduplicated,
  updateMessageInPlace,
} from '../utils/chatReducers';

describe('Chat Message Chronological Ordering & Management', () => {
  const createMockMsg = (
    id: string,
    content: string,
    createdAt: string,
    clientMessageId?: string
  ): MessageDto => ({
    id,
    conversationId: 'c1',
    senderId: 'u1',
    senderUsername: 'alice',
    senderDisplayName: 'Alice',
    content,
    isDeleted: false,
    createdAt,
    clientMessageId,
  });

  const msg1 = createMockMsg('m1', 'Hello 1', '2026-09-22T10:00:00Z');
  const msg2 = createMockMsg('m2', 'Hello 2', '2026-09-22T10:01:00Z');
  const msg3 = createMockMsg('m3', 'Hello 3', '2026-09-22T10:02:00Z');
  const msg4 = createMockMsg('m4', 'Hello 4', '2026-09-22T10:03:00Z');

  it('normalizes server descending messages into chronological order (oldest to newest)', () => {
    const serverDescending = [msg3, msg2, msg1];
    const normalized = normalizeDescendingMessages(serverDescending);

    expect(normalized).toHaveLength(3);
    expect(normalized[0].id).toBe('m1');
    expect(normalized[1].id).toBe('m2');
    expect(normalized[2].id).toBe('m3');
  });

  it('appends outgoing and realtime incoming messages to the bottom', () => {
    const initial = [msg1, msg2, msg3];
    const updated = appendMessageDeduplicated(initial, msg4);

    expect(updated).toHaveLength(4);
    expect(updated[3].id).toBe('m4');
    expect(updated[0].id).toBe('m1');
  });

  it('deduplicates incoming messages by ID (case-insensitive) when appended', () => {
    const initial = [msg1, msg2, msg3];
    const duplicate = appendMessageDeduplicated(initial, { ...msg3, id: 'M3' });

    expect(duplicate).toHaveLength(3);
    expect(duplicate).toEqual(initial);
  });

  it('replaces optimistic message when server message arrives with matching clientMessageId', () => {
    const optimistic = createMockMsg('temp-uuid-1', 'Optimistic', '2026-09-22T10:03:00Z', 'client-abc');
    const initial = [msg1, msg2, optimistic];
    const confirmed = createMockMsg('server-m4', 'Optimistic', '2026-09-22T10:03:00Z', 'CLIENT-ABC');

    const result = appendMessageDeduplicated(initial, confirmed);
    expect(result).toHaveLength(3);
    expect(result[2].id).toBe('server-m4');
  });

  it('prepends older historical messages to the top while deduplicating and preserving chronological order', () => {
    const current = [msg3, msg4];
    const olderFromServer = [msg3, msg2, msg1];
    const prepended = prependOlderMessagesDeduplicated(current, olderFromServer);

    expect(prepended).toHaveLength(4);
    expect(prepended.map((m) => m.id)).toEqual(['m1', 'm2', 'm3', 'm4']);
  });

  it('updates messages in place without altering list order', () => {
    const initial = [msg1, msg2, msg3];
    const editedMsg2 = { ...msg2, id: 'M2', content: 'Hello 2 edited' };
    const result = updateMessageInPlace(initial, editedMsg2);

    expect(result).toHaveLength(3);
    expect(result[1].content).toBe('Hello 2 edited');
    expect(result[0].id).toBe('m1');
    expect(result[2].id).toBe('m3');
  });

  it('deletes message in place and updates content to revoked notice', () => {
    const initial = [msg1, msg2, msg3];
    const result = deleteMessageInPlace(initial, 'M2');

    expect(result).toHaveLength(3);
    expect(result[1].id).toBe('m2');
    expect(result[1].isDeleted).toBe(true);
    expect(result[1].content).toBe('Tin nhắn đã bị thu hồi');
  });
});
