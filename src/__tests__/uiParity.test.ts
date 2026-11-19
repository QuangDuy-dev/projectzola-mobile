import { describe, expect, it } from 'vitest';
import {
  calculatePollPercentages,
  canUserSendMessage,
  togglePollMultipleChoice,
  togglePollSingleChoice,
} from '../utils/chatReducers';
import { formatDateTime, formatRelativeTime } from '../utils/formatters';
import {
  getMentionQuery,
  getMentionSuggestions,
  insertMention,
} from '../utils/mentionHelper';
import { parseWaveformJson } from '../utils/waveformHelper';

describe('UI & Parity Helpers Deep Verification', () => {
  describe('Waveform parsing (Milestone 2 Parity)', () => {
    it('parses waveform to exactly 48 bars by default', () => {
      const emptyWave = parseWaveformJson(null);
      expect(emptyWave).toHaveLength(48);

      const jsonWave = JSON.stringify([0.2, 0.4, 0.8, 0.5, 0.1]);
      const parsed = parseWaveformJson(jsonWave, 48);
      expect(parsed).toHaveLength(48);
      expect(parsed.every((v) => v >= 0.08 && v <= 1.0)).toBe(true);
    });
  });

  describe('Poll toggle voting logic (Milestone 2 Parity)', () => {
    it('toggles single choice correctly (same option unselects to empty array)', () => {
      expect(togglePollSingleChoice(null, 'opt1')).toEqual(['opt1']);
      expect(togglePollSingleChoice('opt1', 'opt1')).toEqual([]);
      expect(togglePollSingleChoice('opt1', 'opt2')).toEqual(['opt2']);
    });

    it('toggles multiple choices correctly', () => {
      const step1 = togglePollMultipleChoice([], 'opt1');
      expect(step1).toEqual(['opt1']);

      const step2 = togglePollMultipleChoice(step1, 'opt2');
      expect(step2).toEqual(['opt1', 'opt2']);

      const step3 = togglePollMultipleChoice(step2, 'opt1');
      expect(step3).toEqual(['opt2']);
    });

    it('calculates 0% safely without division by zero NaN', () => {
      const options = [
        { id: '1', voteCount: 0 },
        { id: '2', voteCount: 0 },
      ];
      const percentages = calculatePollPercentages(options);
      expect(percentages).toEqual([
        { id: '1', percent: 0 },
        { id: '2', percent: 0 },
      ]);
    });
  });

  describe('Mention regex and special characters handling', () => {
    it('handles members with special regex characters in name safely', () => {
      const members = [
        {
          userId: 'user-1',
          username: 'alice',
          displayName: 'Alice (QA/Dev)',
          nickname: 'Alice [Lead]',
        },
        {
          userId: 'user-2',
          username: 'bob',
          displayName: 'Bob + Charlie',
          nickname: null,
        },
      ];

      const suggestions = getMentionSuggestions(members, 'alice', true);
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions.some((s) => s.displayName === 'Alice [Lead]')).toBe(true);

      const rawText = 'Xin chào @Alice [Lead] và @Bob + Charlie';
      const mentionedIds: string[] = [];

      for (const m of members) {
        const rawName = m.nickname || m.displayName;
        const escaped = rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const pattern = new RegExp(`@${escaped}(?:$|[\\s.,!?:;])`, 'i');
        if (pattern.test(rawText)) {
          mentionedIds.push(m.userId);
        }
      }

      expect(mentionedIds).toContain('user-1');
      expect(mentionedIds).toContain('user-2');
    });

    it('identifies @ mention trigger and inserts mention text', () => {
      const input = 'Chào @Al';
      const query = getMentionQuery(input, input.length);
      expect(query.isMentioning).toBe(true);
      expect(query.query).toBe('Al');

      const { newText } = insertMention(input, query.startIndex, query.query.length, {
        id: 'user-1',
        displayName: 'Alice',
        username: 'alice',
      });
      expect(newText).toBe('Chào @Alice ');
    });
  });

  describe('Group chat permissions (canUserSendMessage)', () => {
    it('blocks sending when group is disbanded', () => {
      const conv = {
        id: 'conv-1',
        type: 'Group',
        isDisbanded: true,
        onlyAdminsCanSend: false,
        members: [{ userId: 'user-1', username: 'alice', displayName: 'Alice', role: 'Owner' }],
      };
      const check = canUserSendMessage(conv as any, 'user-1');
      expect(check.canSend).toBe(false);
      expect(check.reason).toBe('disbanded');
    });

    it('blocks sending when only admins can send and user is regular member', () => {
      const conv = {
        id: 'conv-2',
        type: 'Group',
        isDisbanded: false,
        onlyAdminsCanSend: true,
        members: [{ userId: 'user-2', username: 'bob', displayName: 'Bob', role: 'Member' }],
      };
      const check = canUserSendMessage(conv as any, 'user-2');
      expect(check.canSend).toBe(false);
      expect(check.reason).toBe('admin_only');
    });

    it('allows sending when user is Admin or Owner', () => {
      const conv = {
        id: 'conv-3',
        type: 'Group',
        isDisbanded: false,
        onlyAdminsCanSend: true,
        members: [{ userId: 'user-3', username: 'boss', displayName: 'Boss', role: 'Admin' }],
      };
      const check = canUserSendMessage(conv as any, 'user-3');
      expect(check.canSend).toBe(true);
    });
  });

  describe('Formatters (relative and date-time)', () => {
    it('formats relative time for recent timestamps', () => {
      const now = new Date().toISOString();
      expect(formatRelativeTime(now)).toBe('Vừa xong');
    });

    it('formats date time string into readable Vietnamese format', () => {
      const iso = '2026-11-19T10:30:00.000Z';
      const formatted = formatDateTime(iso);
      expect(formatted).toBeTruthy();
    });
  });
});
