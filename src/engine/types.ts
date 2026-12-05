export type Phase = 'setup' | 'drawing' | 'finished';
export type OwnGiftRule = 'keep' | 'redraw';
export type RevealMode = 'instant' | 'grand';

export interface Person {
  id: string;
  name: string;
  emoji: string;
}

export interface Gift {
  /** Physical label on the wrapped gift, 1..N. */
  number: number;
  /** Who brought it — null when anonymous. Secret until the reveal. */
  giverId: string | null;
  /** Cryptic teaser from the giver, shown during the draw. */
  hint: string;
}

export interface Draw {
  personId: string;
  giftNumber: number;
  /** True when the drawn gift is the one this person brought. */
  ownGift: boolean;
  /** Set on both draws when the last-person forced swap fired. */
  swappedWithPersonId: string | null;
  at: number;
}

export interface Settings {
  ownGiftRule: OwnGiftRule;
  revealMode: RevealMode;
  sound: boolean;
}

export interface PartyState {
  version: 1;
  phase: Phase;
  /** Turn order = this order (host arranges around the circle). */
  people: Person[];
  gifts: Gift[];
  draws: Draw[];
  settings: Settings;
}

/** Injectable uniform RNG: returns an integer in [0, maxExclusive). */
export type Rng = (maxExclusive: number) => number;

export type StartCheck =
  | { ok: true }
  | { ok: false; reason: 'need-more-people' | 'gift-count-mismatch' };
