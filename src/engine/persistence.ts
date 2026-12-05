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
    return s as PartyState;
  } catch {
    return null;
  }
}
