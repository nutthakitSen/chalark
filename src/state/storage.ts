import { serialize, deserialize } from '../engine/persistence';
import type { PartyState } from '../engine/types';

const KEY = 'chalark:party:v1';

export function loadParty(): PartyState | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw === null ? null : deserialize(raw);
  } catch {
    return null;
  }
}

export function saveParty(state: PartyState): void {
  try {
    localStorage.setItem(KEY, serialize(state));
  } catch {
    // Storage full or blocked (private mode) — the party continues in memory.
  }
}

export function clearParty(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
