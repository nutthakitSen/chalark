import { describe, it, expect } from 'vitest';
import { serialize, deserialize } from './persistence';
import {
  createParty,
  addPerson,
  registerGift,
  startDraw,
  drawNext,
} from './engine';

function midParty() {
  let s = createParty();
  s = addPerson(s, 'A', '🎅');
  s = addPerson(s, 'B', '🤶');
  s = registerGift(s, s.people[0].id, 'warm');
  s = registerGift(s, s.people[1].id, '');
  s = startDraw(s);
  return drawNext(s, () => 0);
}

describe('persistence', () => {
  it('roundtrips a mid-party state exactly', () => {
    const s = midParty();
    expect(deserialize(serialize(s))).toEqual(s);
  });

  it('rejects corrupt json', () => {
    expect(deserialize('{oops')).toBeNull();
  });

  it('rejects wrong version', () => {
    const s = midParty();
    expect(deserialize(JSON.stringify({ ...s, version: 2 }))).toBeNull();
  });

  it('rejects invalid phase', () => {
    const s = midParty();
    expect(
      deserialize(JSON.stringify({ ...s, phase: 'dancing' })),
    ).toBeNull();
  });

  it('rejects missing arrays and settings', () => {
    const s = midParty();
    expect(deserialize(JSON.stringify({ ...s, draws: null }))).toBeNull();
    expect(deserialize(JSON.stringify({ ...s, settings: null }))).toBeNull();
    expect(deserialize('42')).toBeNull();
    expect(deserialize('null')).toBeNull();
  });

  it('rejects malformed rows', () => {
    const s = midParty();
    expect(
      deserialize(JSON.stringify({ ...s, people: [{ id: 1 }] })),
    ).toBeNull();
    expect(
      deserialize(JSON.stringify({ ...s, gifts: [{ number: 'x' }] })),
    ).toBeNull();
  });

  it('rejects invalid settings values', () => {
    const s = midParty();
    expect(
      deserialize(
        JSON.stringify({
          ...s,
          settings: { ...s.settings, ownGiftRule: 'explode' },
        }),
      ),
    ).toBeNull();
  });
});
