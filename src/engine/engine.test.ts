import { describe, it, expect } from 'vitest';
import {
  createParty,
  addPerson,
  removePerson,
  registerGift,
  removeGift,
  canStart,
  startDraw,
  drawNext,
} from './engine';
import type { PartyState } from './types';

function partyWith(people: number, gifts: number): PartyState {
  let s = createParty();
  for (let i = 0; i < people; i++) s = addPerson(s, `P${i}`, '🎁');
  for (let i = 0; i < gifts; i++) s = registerGift(s, null, '');
  return s;
}

describe('party setup', () => {
  it('starts empty in setup phase with default settings', () => {
    const s = createParty();
    expect(s.phase).toBe('setup');
    expect(s.people).toEqual([]);
    expect(s.gifts).toEqual([]);
    expect(s.draws).toEqual([]);
    expect(s.settings).toEqual({
      ownGiftRule: 'keep',
      revealMode: 'instant',
      sound: true,
    });
  });

  it('adds people with unique ids and trimmed names', () => {
    let s = createParty();
    s = addPerson(s, '  Best ', '😎');
    s = addPerson(s, 'Mae', '👩');
    expect(s.people.map((p) => p.name)).toEqual(['Best', 'Mae']);
    expect(s.people[0].emoji).toBe('😎');
    expect(new Set(s.people.map((p) => p.id)).size).toBe(2);
  });

  it('rejects empty names', () => {
    expect(() => addPerson(createParty(), '   ', '🎁')).toThrow();
  });

  it('numbers gifts sequentially from 1 and keeps giver/hint', () => {
    let s = partyWith(2, 0);
    s = registerGift(s, s.people[0].id, 'something warm');
    s = registerGift(s, null, '');
    expect(s.gifts.map((g) => g.number)).toEqual([1, 2]);
    expect(s.gifts[0].giverId).toBe(s.people[0].id);
    expect(s.gifts[0].hint).toBe('something warm');
    expect(s.gifts[1].giverId).toBeNull();
  });

  it('removing a gift renumbers the rest', () => {
    let s = partyWith(0, 3);
    s = removeGift(s, 1);
    expect(s.gifts.map((g) => g.number)).toEqual([1, 2]);
  });

  it('removing a person anonymizes their gifts', () => {
    let s = partyWith(2, 0);
    const [a, b] = s.people;
    s = registerGift(s, a.id, 'hint');
    s = registerGift(s, b.id, '');
    s = removePerson(s, a.id);
    expect(s.people).toHaveLength(1);
    expect(s.gifts[0].giverId).toBeNull();
    expect(s.gifts[1].giverId).toBe(b.id);
  });

  it('gates start: needs >=2 people and equal gift count', () => {
    expect(canStart(partyWith(0, 0))).toEqual({
      ok: false,
      reason: 'need-more-people',
    });
    expect(canStart(partyWith(1, 1))).toEqual({
      ok: false,
      reason: 'need-more-people',
    });
    expect(canStart(partyWith(3, 2))).toEqual({
      ok: false,
      reason: 'gift-count-mismatch',
    });
    expect(canStart(partyWith(3, 3))).toEqual({ ok: true });
  });

  it('startDraw flips phase and refuses invalid setups', () => {
    expect(() => startDraw(partyWith(2, 1))).toThrow();
    const s = startDraw(partyWith(2, 2));
    expect(s.phase).toBe('drawing');
    expect(s.draws).toEqual([]);
  });

  it('startDraw refuses to restart a drawing or finished party', () => {
    const drawing = startDraw(partyWith(2, 2));
    expect(drawing.phase).toBe('drawing');
    expect(() => startDraw(drawing)).toThrow();

    let finished = drawing;
    finished = drawNext(finished, () => 0);
    finished = drawNext(finished, () => 0);
    expect(finished.phase).toBe('finished');
    expect(() => startDraw(finished)).toThrow();
    expect(finished.phase).toBe('finished');
  });

  it('rejects setup edits once drawing started', () => {
    const s = startDraw(partyWith(2, 2));
    expect(() => addPerson(s, 'Late', '🎅')).toThrow();
    expect(() => registerGift(s, null, '')).toThrow();
    expect(() => removeGift(s, 1)).toThrow();
    expect(() => removePerson(s, s.people[0].id)).toThrow();
  });
});
