import type { PartyState } from './types';

const PHASES = ['setup', 'drawing', 'finished'] as const;
const OWN_RULES = ['keep', 'redraw'] as const;
const REVEAL_MODES = ['instant', 'grand'] as const;

export function serialize(state: PartyState): string {
  return JSON.stringify(state);
}

/**
 * Guarded parse of a persisted party. Returns null on anything malformed —
 * the caller falls back to a fresh party rather than crashing mid-celebration.
 */
export function deserialize(json: string): PartyState | null {
  try {
    const raw: unknown = JSON.parse(json);
    if (typeof raw !== 'object' || raw === null) return null;
    const s = raw as Partial<PartyState>;
    if (s.version !== 1) return null;
    if (!PHASES.includes(s.phase as (typeof PHASES)[number])) return null;
    if (
      !Array.isArray(s.people) ||
      !Array.isArray(s.gifts) ||
      !Array.isArray(s.draws)
    ) {
      return null;
    }
    const st = s.settings;
    if (typeof st !== 'object' || st === null) return null;
    if (
      !OWN_RULES.includes(st.ownGiftRule) ||
      !REVEAL_MODES.includes(st.revealMode) ||
      typeof st.sound !== 'boolean'
    ) {
      return null;
    }
    if (
      !s.people.every(
        (p) =>
          p !== null &&
          typeof p === 'object' &&
          typeof p.id === 'string' &&
          typeof p.name === 'string' &&
          typeof p.emoji === 'string',
      )
    ) {
      return null;
    }
    if (
      !s.gifts.every(
        (g) =>
          g !== null &&
          typeof g === 'object' &&
          typeof g.number === 'number' &&
          typeof g.hint === 'string' &&
          (g.giverId === null || typeof g.giverId === 'string'),
      )
    ) {
      return null;
    }
    if (
      !s.draws.every(
        (d) =>
          d !== null &&
          typeof d === 'object' &&
          typeof d.personId === 'string' &&
          typeof d.giftNumber === 'number' &&
          typeof d.ownGift === 'boolean',
      )
    ) {
      return null;
    }

    const people = s.people;
    const gifts = s.gifts;
    const draws = s.draws;

    // People: ids must be unique.
    const personIds = new Set(people.map((p) => p.id));
    if (personIds.size !== people.length) return null;

    // Gifts: numbers are unique positive integers covering exactly 1..gifts.length,
    // and every giver is either anonymous or a known person.
    const giftNumbers = new Set<number>();
    for (const g of gifts) {
      if (!Number.isInteger(g.number)) return null;
      if (g.number < 1 || g.number > gifts.length) return null;
      giftNumbers.add(g.number);
    }
    if (giftNumbers.size !== gifts.length) return null;
    if (
      !gifts.every(
        (g) => g.giverId === null || personIds.has(g.giverId as string),
      )
    ) {
      return null;
    }

    // Draws: a prefix of the turn order, one lot each, all references live.
    if (draws.length > people.length) return null;
    const drawnPeople = new Set<string>();
    const drawnNumbers = new Set<number>();
    for (let i = 0; i < draws.length; i++) {
      const d = draws[i];
      if (!personIds.has(d.personId) || !giftNumbers.has(d.giftNumber)) {
        return null;
      }
      if (drawnPeople.has(d.personId) || drawnNumbers.has(d.giftNumber)) {
        return null;
      }
      drawnPeople.add(d.personId);
      drawnNumbers.add(d.giftNumber);
      // Turn order invariant: draws[i] belongs to people[i].
      if (d.personId !== people[i].id) return null;
      if (
        d.swappedWithPersonId !== null &&
        !personIds.has(d.swappedWithPersonId as string)
      ) {
        return null;
      }
      if (typeof d.at !== 'number' || !Number.isFinite(d.at)) return null;
    }

    // Phase consistency with the counts above.
    const countsMatch = gifts.length === people.length;
    if (s.phase === 'setup' && draws.length !== 0) return null;
    if (s.phase === 'drawing') {
      if (people.length < 2 || !countsMatch) return null;
      if (draws.length >= people.length) return null;
    }
    if (s.phase === 'finished') {
      if (people.length < 2 || !countsMatch) return null;
      if (draws.length !== people.length) return null;
    }

    return s as PartyState;
  } catch {
    return null;
  }
}
