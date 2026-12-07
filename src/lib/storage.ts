import type { AppState } from '../domain/types';

export const STORAGE_KEY = 'fabula-rag:state:v1';

const isAppState = (value: unknown): value is AppState =>
  typeof value === 'object' &&
  value !== null &&
  (value as AppState).version === 1 &&
  Array.isArray((value as AppState).library) &&
  Array.isArray((value as AppState).encounters);

export const parseState = (raw: string | null): AppState | null => {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAppState(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const loadState = (): AppState | null => parseState(localStorage.getItem(STORAGE_KEY));

export const saveState = (state: AppState): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    console.error('Falha ao salvar o estado', error);
    return false;
  }
};
