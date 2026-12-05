import { describe, it, expect } from 'vitest';
import {
  createParty,
  addPerson,
  registerGift,
  startDraw,
  recordDraw,
  remainingNumbers,
} from './engine';
import type { PartyState } from './types';

function party2(): PartyState {
  let s = createParty();
  s = addPerson(s, 'A', '🎅');
  s = addPerson(s, 'B', '🤶');
  s = registerGift(s, s.people[0].id, '');
  s = registerGift(s, s.people[1].id, '');
  return startDraw(s);
}

describe('recorder mode (physical box)', () => {
  it('records the physically drawn number as-is, even own gift', () => {
    let s = party2();
    s = recordDraw(s, 1); // A drew their own gift from the real box — reality stands
    expect(s.draws[0]).toMatchObject({
      personId: s.people[0].id,
      giftNumber: 1,
      ownGift: true,
      swappedWithPersonId: null,
    });
  });

  it('rejects numbers already drawn or not in the pile', () => {
    let s = party2();
    s = recordDraw(s, 2);
    expect(() => recordDraw(s, 2)).toThrow();
    expect(() => recordDraw(s, 9)).toThrow();
    expect(() => recordDraw(s, 0)).toThrow();
  });

  it('finishes the party when all lots are recorded', () => {
    let s = party2();
    s = recordDraw(s, 2);
    s = recordDraw(s, 1);
    expect(s.phase).toBe('finished');
    expect(remainingNumbers(s)).toEqual([]);
  });
});
