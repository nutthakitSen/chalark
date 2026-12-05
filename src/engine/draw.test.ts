import { describe, it, expect } from 'vitest';
import {
  createParty,
  addPerson,
  registerGift,
  startDraw,
  drawNext,
  currentPerson,
  remainingNumbers,
  undoLast,
} from './engine';
import type { PartyState, Rng } from './types';

/** Deterministic test RNG (mulberry32). */
function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return (max) => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % max;
  };
}

function partyOf3(): PartyState {
  let s = createParty();
  s = addPerson(s, 'A', '🎅');
  s = addPerson(s, 'B', '🤶');
  s = addPerson(s, 'C', '🧑‍🎄');
  s = registerGift(s, s.people[0].id, '');
  s = registerGift(s, s.people[1].id, '');
  s = registerGift(s, s.people[2].id, '');
  return startDraw(s);
}

describe('the draw', () => {
  it('follows people order, each person exactly once', () => {
    let s = partyOf3();
    expect(currentPerson(s)?.name).toBe('A');
    s = drawNext(s, mulberry32(1));
    expect(currentPerson(s)?.name).toBe('B');
    s = drawNext(s, mulberry32(2));
    expect(currentPerson(s)?.name).toBe('C');
    s = drawNext(s, mulberry32(3));
    expect(s.phase).toBe('finished');
    expect(currentPerson(s)).toBeNull();
    expect(s.draws.map((d) => d.personId)).toEqual(
      s.people.map((p) => p.id),
    );
  });

  it('never repeats a gift number across a full party (50 seeded parties of 6)', () => {
    for (let seed = 0; seed < 50; seed++) {
      let s = createParty();
      for (let i = 0; i < 6; i++) s = addPerson(s, `P${i}`, '🎁');
      for (let i = 0; i < 6; i++) s = registerGift(s, null, '');
      s = startDraw(s);
      const rng = mulberry32(seed);
      while (s.phase === 'drawing') s = drawNext(s, rng);
      expect(new Set(s.draws.map((d) => d.giftNumber)).size).toBe(6);
      expect(new Set(s.draws.map((d) => d.personId)).size).toBe(6);
    }
  });

  it('remainingNumbers shrinks by the drawn number', () => {
    let s = partyOf3();
    expect(remainingNumbers(s)).toEqual([1, 2, 3]);
    s = drawNext(s, mulberry32(7));
    const drawn = s.draws[0].giftNumber;
    expect(remainingNumbers(s)).toHaveLength(2);
    expect(remainingNumbers(s)).not.toContain(drawn);
  });

  it('refuses to draw when finished', () => {
    let s = partyOf3();
    const rng = mulberry32(1);
    while (s.phase === 'drawing') s = drawNext(s, rng);
    expect(() => drawNext(s, rng)).toThrow();
  });

  it('undoLast returns the number to the pool and steps back a turn', () => {
    let s = partyOf3();
    s = drawNext(s, mulberry32(7));
    s = undoLast(s);
    expect(s.draws).toEqual([]);
    expect(remainingNumbers(s)).toEqual([1, 2, 3]);
    expect(currentPerson(s)?.name).toBe('A');
    expect(s.phase).toBe('drawing');
    expect(() => undoLast(s)).toThrow();
  });

  it('undo from finished returns to drawing', () => {
    let s = partyOf3();
    const rng = mulberry32(4);
    while (s.phase === 'drawing') s = drawNext(s, rng);
    s = undoLast(s);
    expect(s.phase).toBe('drawing');
    expect(s.draws).toHaveLength(2);
    expect(currentPerson(s)?.name).toBe('C');
  });

  it('first-draw distribution is roughly uniform (2000 seeded trials, 4 lots)', () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 2000; i++) {
      let s = createParty();
      for (let j = 0; j < 4; j++) s = addPerson(s, `P${j}`, '🎁');
      for (let j = 0; j < 4; j++) s = registerGift(s, null, '');
      s = startDraw(s);
      s = drawNext(s, mulberry32(i * 7919 + 13));
      counts[s.draws[0].giftNumber - 1]++;
    }
    for (const c of counts) {
      expect(c).toBeGreaterThan(350);
      expect(c).toBeLessThan(650);
    }
  });

  it('works with the default crypto rng (bijection, party of 4)', () => {
    let s = createParty();
    for (let i = 0; i < 4; i++) s = addPerson(s, `P${i}`, '🎁');
    for (let i = 0; i < 4; i++) s = registerGift(s, null, '');
    s = startDraw(s);
    while (s.phase === 'drawing') s = drawNext(s);
    expect(new Set(s.draws.map((d) => d.giftNumber)).size).toBe(4);
  });
});
