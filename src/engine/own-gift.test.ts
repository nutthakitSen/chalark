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

/** Party where each gift is given by the person at givers[i]. */
function giverParty(givers: number[], rule: 'keep' | 'redraw'): PartyState {
  let s = createParty();
  s = { ...s, settings: { ...s.settings, ownGiftRule: rule } };
  for (let i = 0; i < givers.length; i++) s = addPerson(s, `P${i + 1}`, '🎁');
  givers.forEach((g) => (s = registerGift(s, s.people[g].id, '')));
  return startDraw(s);
}

/** RNG that fails loudly if asked for an empty range (rng(0) is a crash). */
const guarded = (vals: number[]): Rng => {
  const inner = seq(...vals);
  return (max) => {
    if (max <= 0) throw new RangeError(`rng called with ${max}`);
    return inner(max);
  };
};

describe('own-gift redraw: pool of only own lots (crash fix)', () => {
  it('3 people, every gift from person 1: first draw keeps the own lot, no throw', () => {
    const s = giverParty([0, 0, 0], 'redraw');
    const next = drawNext(s, guarded([0]));
    expect(next.draws).toHaveLength(1);
    expect(next.draws[0]).toMatchObject({
      personId: s.people[0].id,
      giftNumber: 1,
      ownGift: true,
      swappedWithPersonId: null,
    });
    expect(next.phase).toBe('drawing');
  });

  it('4 people, every gift from person 1: first draw keeps the own lot, no throw', () => {
    const s = giverParty([0, 0, 0, 0], 'redraw');
    const next = drawNext(s, guarded([0]));
    expect(next.draws[0].ownGift).toBe(true);
    expect(next.draws[0].swappedWithPersonId).toBeNull();
  });

  it('all gifts from the last person: own lot stands flagged, no crash, bijection holds', () => {
    let s = giverParty([2, 2, 2], 'redraw');
    const rng = guarded([0, 0, 0, 0]);
    while (s.phase === 'drawing') s = drawNext(s, rng);
    const [a, b, c] = s.people;
    expect(s.draws.find((d) => d.personId === a.id)!.giftNumber).toBe(1);
    expect(s.draws.find((d) => d.personId === b.id)!.giftNumber).toBe(2);
    const dC = s.draws.find((d) => d.personId === c.id)!;
    expect(dC.giftNumber).toBe(3);
    expect(dC.ownGift).toBe(true);
    expect(dC.swappedWithPersonId).toBeNull();
    expect(new Set(s.draws.map((d) => d.giftNumber))).toEqual(
      new Set([1, 2, 3]),
    );
  });

  it('R2: forced swap target holds a non-own gift, so nobody ends with their own', () => {
    // gifts 1 -> P3, 2 -> P1, 3 -> P3 (multi-gift giver)
    let s = giverParty([2, 0, 2], 'redraw');
    s = drawNext(s, guarded([1, 0])); // P1 draws own 2 -> reroll to 1
    s = drawNext(s, guarded([0])); // P2 draws 2
    s = drawNext(s, guarded([0, 0])); // P3 only own 3 left -> must swap with P2
    expect(s.phase).toBe('finished');
    expect(s.draws.filter((d) => d.ownGift)).toHaveLength(0);
    const [p1, p2, p3] = s.people;
    expect(s.draws.find((d) => d.personId === p1.id)!.giftNumber).toBe(1);
    expect(s.draws.find((d) => d.personId === p2.id)!.giftNumber).toBe(3);
    const dP3 = s.draws.find((d) => d.personId === p3.id)!;
    expect(dP3.giftNumber).toBe(2);
    expect(dP3.ownGift).toBe(false);
    expect(dP3.swappedWithPersonId).toBe(p2.id);
    expect(s.draws.find((d) => d.personId === p2.id)!.swappedWithPersonId).toBe(
      p3.id,
    );
    expect(new Set(s.draws.map((d) => d.giftNumber))).toEqual(
      new Set([1, 2, 3]),
    );
  });
});
