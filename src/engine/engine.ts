import type {
  PartyState,
  Person,
  Gift,
  Settings,
  StartCheck,
  Draw,
  Rng,
  Phase,
} from './types';

const DEFAULT_SETTINGS: Settings = {
  ownGiftRule: 'keep',
  revealMode: 'instant',
  sound: true,
};

export function createParty(): PartyState {
  return {
    version: 1,
    phase: 'setup',
    people: [],
    gifts: [],
    draws: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function assertSetup(state: PartyState): void {
  if (state.phase !== 'setup') {
    throw new Error('party already started — setup is locked');
  }
}

export function addPerson(
  state: PartyState,
  name: string,
  emoji: string,
): PartyState {
  assertSetup(state);
  const trimmed = name.trim();
  if (!trimmed) throw new Error('name must not be empty');
  const person: Person = { id: crypto.randomUUID(), name: trimmed, emoji };
  return { ...state, people: [...state.people, person] };
}

export function removePerson(state: PartyState, personId: string): PartyState {
  assertSetup(state);
  return {
    ...state,
    people: state.people.filter((p) => p.id !== personId),
    // The gift stays in the pile; its giver becomes anonymous.
    gifts: state.gifts.map((g) =>
      g.giverId === personId ? { ...g, giverId: null } : g,
    ),
  };
}

export function registerGift(
  state: PartyState,
  giverId: string | null,
  hint: string,
): PartyState {
  assertSetup(state);
  if (giverId !== null && !state.people.some((p) => p.id === giverId)) {
    throw new Error('unknown giver');
  }
  const gift: Gift = {
    number: state.gifts.length + 1,
    giverId,
    hint: hint.trim(),
  };
  return { ...state, gifts: [...state.gifts, gift] };
}

/** Setup-only. Renumbers remaining gifts — host must relabel physical gifts. */
export function removeGift(state: PartyState, number: number): PartyState {
  assertSetup(state);
  const gifts = state.gifts
    .filter((g) => g.number !== number)
    .map((g, i) => ({ ...g, number: i + 1 }));
  return { ...state, gifts };
}

export function canStart(state: PartyState): StartCheck {
  if (state.people.length < 2) return { ok: false, reason: 'need-more-people' };
  if (state.gifts.length !== state.people.length) {
    return { ok: false, reason: 'gift-count-mismatch' };
  }
  return { ok: true };
}

export function startDraw(state: PartyState): PartyState {
  assertSetup(state);
  const check = canStart(state);
  if (!check.ok) throw new Error(`cannot start: ${check.reason}`);
  return { ...state, phase: 'drawing' };
}

/** Uniform integer in [0, maxExclusive) via crypto — rejection sampling, no modulo bias. */
export function randomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError('maxExclusive must be a positive integer');
  }
  if (maxExclusive === 1) return 0;
  const limit = Math.floor(0x1_0000_0000 / maxExclusive) * maxExclusive;
  const buf = new Uint32Array(1);
  let x: number;
  do {
    crypto.getRandomValues(buf);
    x = buf[0];
  } while (x >= limit);
  return x % maxExclusive;
}

export function currentPerson(state: PartyState): Person | null {
  if (state.phase !== 'drawing') return null;
  return state.people[state.draws.length] ?? null;
}

export function remainingNumbers(state: PartyState): number[] {
  const drawn = new Set(state.draws.map((d) => d.giftNumber));
  return state.gifts.map((g) => g.number).filter((n) => !drawn.has(n));
}

function giverOf(state: PartyState, giftNumber: number): string | null {
  return state.gifts.find((g) => g.number === giftNumber)?.giverId ?? null;
}

/**
 * Draw the next lot. House rule 'redraw' avoids own gifts — this deliberately
 * biases the distribution slightly (accepted tradition, not a fairness bug).
 * All-own-pool edge (last person, or multi-gift givers mid-party): forced
 * swap with a random earlier draw holding a gift that is not own for this
 * person; both draws
 * carry swappedWithPersonId for the animation. When no such draw exists (e.g.
 * multi-gift givers, or one person brought every gift) the own pick is
 * unavoidable: it stands flagged instead of throwing.
 */
export function drawNext(state: PartyState, rng: Rng = randomInt): PartyState {
  if (state.phase !== 'drawing') throw new Error('not in drawing phase');
  const person = currentPerson(state);
  if (!person) throw new Error('no current person');
  const pool = remainingNumbers(state);
  const isOwn = (n: number): boolean => giverOf(state, n) === person.id;

  let pick = pool[rng(pool.length)];
  let swappedWithPersonId: string | null = null;
  let draws = state.draws;

  if (isOwn(pick) && state.settings.ownGiftRule === 'redraw') {
    const others = pool.filter((n) => !isOwn(n));
    if (others.length > 0) {
      pick = others[rng(others.length)];
    } else {
      // Every remaining lot is own. Trade with an earlier draw that holds a
      // gift that is not own for this person; rng(0) is never called.
      const candidates = draws
        .map((d, i) => ({ d, i }))
        .filter(({ d }) => !isOwn(d.giftNumber));
      if (candidates.length > 0) {
        const { d: other, i: j } = candidates[rng(candidates.length)];
        const otherNumber = other.giftNumber;
        draws = draws.map((d, i) =>
          i === j
            ? {
                ...d,
                giftNumber: pick,
                ownGift: giverOf(state, pick) === d.personId,
                swappedWithPersonId: person.id,
              }
            : d,
        );
        pick = otherNumber;
        swappedWithPersonId = other.personId;
      }
      // No rescue target: the own lot stands (ownGift stays true below).
    }
  }

  const draw: Draw = {
    personId: person.id,
    giftNumber: pick,
    ownGift: isOwn(pick),
    swappedWithPersonId,
    at: Date.now(),
  };
  const nextDraws = [...draws, draw];
  const phase: Phase =
    nextDraws.length === state.people.length ? 'finished' : 'drawing';
  return { ...state, draws: nextDraws, phase };
}

/** Recorder mode: the physical box was drawn; host records the real number. */
export function recordDraw(state: PartyState, giftNumber: number): PartyState {
  if (state.phase !== 'drawing') throw new Error('not in drawing phase');
  const person = currentPerson(state);
  if (!person) throw new Error('no current person');
  if (!remainingNumbers(state).includes(giftNumber)) {
    throw new Error('lot not in the pool');
  }
  const draw: Draw = {
    personId: person.id,
    giftNumber,
    ownGift: giverOf(state, giftNumber) === person.id,
    swappedWithPersonId: null,
    at: Date.now(),
  };
  const draws = [...state.draws, draw];
  const phase: Phase =
    draws.length === state.people.length ? 'finished' : 'drawing';
  return { ...state, draws, phase };
}

/** Host misclick rescue. Restores the earlier draw too when undoing a forced swap. */
export function undoLast(state: PartyState): PartyState {
  if (state.phase === 'setup' || state.draws.length === 0) {
    throw new Error('nothing to undo');
  }
  const last = state.draws[state.draws.length - 1];
  let draws = state.draws.slice(0, -1);
  if (last.swappedWithPersonId !== null) {
    draws = draws.map((d) =>
      d.personId === last.swappedWithPersonId &&
      d.swappedWithPersonId === last.personId
        ? {
            ...d,
            giftNumber: last.giftNumber,
            ownGift: giverOf(state, last.giftNumber) === d.personId,
            swappedWithPersonId: null,
          }
        : d,
    );
  }
  return { ...state, draws, phase: 'drawing' };
}
