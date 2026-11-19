import { describe, it, expect } from 'vitest';
import {
  calculatePollPercentages,
  togglePollMultipleChoice,
  togglePollSingleChoice,
} from '../utils/chatReducers';

interface PollOption {
  id: string;
  text: string;
  voteCount: number;
  votedByCurrentUser: boolean;
}

describe('chatPoll logic and calculations (M7)', () => {
  it('calculates correct percentages for poll options', () => {
    const options: PollOption[] = [
      { id: '1', text: 'Option A', voteCount: 3, votedByCurrentUser: false },
      { id: '2', text: 'Option B', voteCount: 1, votedByCurrentUser: false },
    ];
    const results = calculatePollPercentages(options);
    expect(results[0].percent).toBe(75);
    expect(results[1].percent).toBe(25);
  });

  it('handles 0 total votes without division by zero (returns 0%)', () => {
    const options: PollOption[] = [
      { id: '1', text: 'A', voteCount: 0, votedByCurrentUser: false },
      { id: '2', text: 'B', voteCount: 0, votedByCurrentUser: false },
    ];
    const results = calculatePollPercentages(options);
    expect(results[0].percent).toBe(0);
    expect(results[1].percent).toBe(0);
  });

  it('toggles single choice selection correctly', () => {
    expect(togglePollSingleChoice(null, 'opt1')).toEqual(['opt1']);
    expect(togglePollSingleChoice('opt1', 'opt2')).toEqual(['opt2']);
    expect(togglePollSingleChoice('opt1', 'opt1')).toEqual([]);
  });

  it('toggles multiple choice selections correctly', () => {
    let selected: string[] = [];
    selected = togglePollMultipleChoice(selected, 'opt1');
    expect(selected).toEqual(['opt1']);

    selected = togglePollMultipleChoice(selected, 'opt2');
    expect(selected).toEqual(['opt1', 'opt2']);

    selected = togglePollMultipleChoice(selected, 'opt1');
    expect(selected).toEqual(['opt2']);
  });
});
