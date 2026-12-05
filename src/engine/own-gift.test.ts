import { describe, it, expect } from 'vitest';
import {
  createParty,
  addPerson,
  registerGift,
  startDraw,
  drawNext,
  undoLast,
  currentPerson,
  remainingNumbers,
} from './engine';
import type { PartyState, Rng } from './types';

/** RNG that replays a fixed sequence of indices. */
const seq = (...vals: number[]): Rng => {
  let i = 0;
  return () => vals[i++];
};

function party3(rule: 'keep' | 'redraw', anonymous = false): PartyState {
  let s = createParty();
  s = { ...s, settings: { ...s.settings, ownGiftRule: rule } };
  s = addPerson(s, 'A', '🎅');
  s = addPerson(s, 'B', '🤶');
  s = addPerson(s, 'C', '🧑‍🎄');
  const [a, b, c] = s.people;
  s = registerGift(s, anonymous ? null : a.id, '');
  s = registerGift(s, anonymous ? null : b.id, '');
  s = registerGift(s, anonymous ? null : c.id, '');
  return startDraw(s);
}

describe('own-gift house rules', () => {
  it('keep rule: drawing your own gift stands, flagged for the comedy moment', () => {
    let s = party3('keep');
    s = drawNext(s, seq(0)); // A picks #1 — A's own gift
    expect(s.draws[0]).toMatchObject({
      giftNumber: 1,
      ownGift: true,
      swappedWithPersonId: null,
    });
  });

  it('redraw rule: own pick is rerolled from the remaining lots', () => {
    let s = party3('redraw');
    s = drawNext(s, seq(0, 0)); // A picks own #1, reroll picks #2
    expect(s.draws[0]).toMatchObject({ giftNumber: 2, ownGift: false });
    expect(remainingNumbers(s)).toEqual([1, 3]);
  });

  it('redraw rule, last person with only own lot left: forced swap resolves', () => {
    let s = party3('redraw');
    // A → #2 (idx1 of [1,2,3]); B → #1 (idx0 of [1,3]);
    // C left [3] = own → rng(1)=0, swap target rng(2)=0 → A.
    s = drawNext(s, seq(1));
    s = drawNext(s, seq(0));
    s = drawNext(s, seq(0, 0));
    expect(s.phase).toBe('finished');
    const [a, b, c] = s.people;
    const dA = s.draws.find((d) => d.personId === a.id)!;
    const dC = s.draws.find((d) => d.personId === c.id)!;
    expect(dA.giftNumber).toBe(3); // A now holds C's gift
    expect(dC.giftNumber).toBe(2); // C now holds A's old lot
    expect(dA.swappedWithPersonId).toBe(c.id);
    expect(dC.swappedWithPersonId).toBe(a.id);
    expect(s.draws.every((d) => !d.ownGift)).toBe(true);
    expect(new Set(s.draws.map((d) => d.giftNumber))).toEqual(
      new Set([1, 2, 3]),
    );
    expect(b.id).toBe(s.draws[1].personId); // B untouched
  });

  it('undo after a forced swap restores the earlier draw', () => {
    let s = party3('redraw');
    s = drawNext(s, seq(1));
    s = drawNext(s, seq(0));
    s = drawNext(s, seq(0, 0));
    s = undoLast(s);
    const [a, , c] = s.people;
    const dA = s.draws.find((d) => d.personId === a.id)!;
    expect(dA.giftNumber).toBe(2); // A's original lot back
    expect(dA.swappedWithPersonId).toBeNull();
    expect(s.draws).toHaveLength(2);
    expect(remainingNumbers(s)).toEqual([3]);
    expect(currentPerson(s)?.id).toBe(c.id);
    expect(s.phase).toBe('drawing');
  });

  it('anonymous gifts are never treated as own gifts', () => {
    let s = party3('redraw', true);
    s = drawNext(s, seq(0));
    expect(s.draws[0].ownGift).toBe(false);
  });
});
