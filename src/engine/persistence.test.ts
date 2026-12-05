import { describe, it, expect } from 'vitest';
import { serialize, deserialize } from './persistence';
import {
  createParty,
  addPerson,
  registerGift,
  startDraw,
  drawNext,
  recordDraw,
} from './engine';
import type { PartyState } from './types';

function midParty() {
  let s = createParty();
  s = addPerson(s, 'A', '🎅');
  s = addPerson(s, 'B', '🤶');
  s = registerGift(s, s.people[0].id, 'warm');
  s = registerGift(s, s.people[1].id, '');
  s = startDraw(s);
  return drawNext(s, () => 0);
}

function finished() {
  let s = createParty();
  s = addPerson(s, 'A', '🎅');
  s = addPerson(s, 'B', '🤶');
  s = registerGift(s, s.people[0].id, '');
  s = registerGift(s, s.people[1].id, '');
  s = startDraw(s);
  s = recordDraw(s, 2);
  s = recordDraw(s, 1);
  return s;
}

/** Structured clone with a targeted mutation applied to the parsed JSON. */
function mutate(
  base: PartyState,
  edit: (raw: Record<string, unknown>) => void,
): string {
  const raw = JSON.parse(serialize(base)) as Record<string, unknown>;
  edit(raw);
  return JSON.stringify(raw);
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

describe('persistence: referential + structural integrity', () => {
  type Raw = Record<string, unknown>;
  const rows = (r: Raw, key: string): Raw[] => r[key] as Raw[];

  it('still accepts valid setup, mid-party and finished states', () => {
    const setup = createParty();
    expect(deserialize(serialize(setup))).toEqual(setup);
    const mid = midParty();
    expect(deserialize(serialize(mid))).toEqual(mid);
    const fin = finished();
    expect(deserialize(serialize(fin))).toEqual(fin);
  });

  it('rejects a draw pointing at a gift number that does not exist', () => {
    const raw = mutate(midParty(), (r) => {
      rows(r, 'draws')[0].giftNumber = 99;
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects a draw pointing at a person that does not exist', () => {
    const raw = mutate(midParty(), (r) => {
      rows(r, 'draws')[0].personId = 'ghost-person';
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects duplicate gift numbers', () => {
    const raw = mutate(finished(), (r) => {
      rows(r, 'gifts')[1].number = rows(r, 'gifts')[0].number;
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects duplicate person ids', () => {
    let s = createParty();
    s = addPerson(s, 'A', '🎅');
    s = addPerson(s, 'B', '🤶');
    const raw = mutate(s, (r) => {
      rows(r, 'people')[1].id = rows(r, 'people')[0].id;
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects more draws than people', () => {
    const raw = mutate(finished(), (r) => {
      rows(r, 'draws').push({ ...rows(r, 'draws')[0] });
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects float gift numbers', () => {
    expect(
      deserialize(
        mutate(finished(), (r) => {
          rows(r, 'gifts')[0].number = 1.5;
        }),
      ),
    ).toBeNull();
    expect(
      deserialize(
        mutate(finished(), (r) => {
          rows(r, 'draws')[0].giftNumber = 1.5;
        }),
      ),
    ).toBeNull();
  });

  it('rejects gift numbers that are not exactly 1..gifts.length', () => {
    const raw = mutate(finished(), (r) => {
      rows(r, 'gifts')[1].number = 3; // gap: 1,3
    });
    expect(deserialize(raw)).toBeNull();
    const zero = mutate(finished(), (r) => {
      rows(r, 'gifts')[0].number = 0;
      rows(r, 'gifts')[1].number = 1;
    });
    expect(deserialize(zero)).toBeNull();
  });

  it('rejects a gift giver that is not a known person', () => {
    const raw = mutate(midParty(), (r) => {
      rows(r, 'gifts')[0].giverId = 'ghost-person';
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects duplicate draw person ids', () => {
    const raw = mutate(finished(), (r) => {
      rows(r, 'draws')[1].personId = rows(r, 'draws')[0].personId;
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects duplicate draw gift numbers', () => {
    const raw = mutate(finished(), (r) => {
      rows(r, 'draws')[1].giftNumber = rows(r, 'draws')[0].giftNumber;
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects a draw.at that is not a number', () => {
    const raw = mutate(midParty(), (r) => {
      rows(r, 'draws')[0].at = 'yesterday';
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects swappedWithPersonId that is not a known person', () => {
    const raw = mutate(finished(), (r) => {
      rows(r, 'draws')[0].swappedWithPersonId = 'ghost-person';
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects draws that are not in turn order', () => {
    const raw = mutate(finished(), (r) => {
      const draws = rows(r, 'draws');
      const a = draws[0].personId;
      draws[0].personId = draws[1].personId;
      draws[1].personId = a;
    });
    expect(deserialize(raw)).toBeNull();
  });

  it('rejects phase/count inconsistencies', () => {
    // setup must have no draws
    const s = midParty();
    expect(
      deserialize(
        JSON.stringify({ ...s, phase: 'setup' }),
      ),
    ).toBeNull();
    // drawing needs >=2 people, equal gift count, and a turn left
    const lone: PartyState = {
      ...createParty(),
      phase: 'drawing',
      people: s.people.slice(0, 1),
      gifts: s.gifts.slice(0, 1),
    };
    expect(deserialize(serialize(lone))).toBeNull();
    expect(
      deserialize(JSON.stringify({ ...s, gifts: s.gifts.slice(0, 1) })),
    ).toBeNull();
    const fin = finished();
    expect(
      deserialize(JSON.stringify({ ...fin, phase: 'drawing' })),
    ).toBeNull();
    // finished needs every person settled
    expect(
      deserialize(JSON.stringify({ ...fin, draws: fin.draws.slice(0, 1) })),
    ).toBeNull();
  });
});
