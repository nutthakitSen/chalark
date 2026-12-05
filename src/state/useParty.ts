import { useCallback, useEffect, useState } from 'react';
import { createParty } from '../engine/engine';
import type { PartyState } from '../engine/types';
import { clearParty, loadParty, saveParty } from './storage';

export interface PartyController {
  state: PartyState;
  update: (fn: (s: PartyState) => PartyState) => void;
  reset: () => void;
}

/** Single source of truth: engine state, persisted on every transition. */
export function useParty(): PartyController {
  const [state, setState] = useState<PartyState>(
    () => loadParty() ?? createParty(),
  );

  useEffect(() => {
    saveParty(state);
  }, [state]);

  const update = useCallback((fn: (s: PartyState) => PartyState) => {
    setState(fn);
  }, []);

  const reset = useCallback(() => {
    clearParty();
    setState(createParty());
  }, []);

  return { state, update, reset };
}
