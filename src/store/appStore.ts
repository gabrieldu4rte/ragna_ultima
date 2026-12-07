import { useSyncExternalStore } from 'react';
import { createStore } from './createStore';
import { reducer } from './reducer';
import { createInitialState } from './defaults';
import { loadState, parseState, saveState, STORAGE_KEY } from '../lib/storage';
import type { AppState, Encounter } from '../domain/types';
import type { Action } from './actions';

export const appStore = createStore<AppState, Action>(reducer, loadState() ?? createInitialState());

export const dispatch = appStore.dispatch;

/**
 * Persistência com debounce + sincronização entre abas.
 * A janela de exibição dos jogadores recebe as mudanças pelo evento `storage`.
 */
const PERSIST_DELAY_MS = 120;
let persistTimer: ReturnType<typeof setTimeout> | undefined;
let lastSerialized = '';

appStore.subscribe(() => {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    const state = appStore.getState();
    if (saveState(state)) lastSerialized = JSON.stringify(state);
  }, PERSIST_DELAY_MS);
});

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY || event.newValue === lastSerialized) return;
  const incoming = parseState(event.newValue);
  if (incoming) {
    lastSerialized = event.newValue ?? '';
    appStore.dispatch({ type: 'state/replace', state: incoming });
  }
});

/** Assina apenas a fatia selecionada. O seletor deve retornar referências estáveis do estado. */
export function useAppStore<T>(selector: (state: AppState) => T): T {
  return useSyncExternalStore(appStore.subscribe, () => selector(appStore.getState()));
}

export const selectActiveEncounter = (state: AppState): Encounter | undefined =>
  state.encounters.find((e) => e.id === state.activeEncounterId);

export const useActiveEncounter = (): Encounter | undefined => useAppStore(selectActiveEncounter);
