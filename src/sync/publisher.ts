import { useEffect, useSyncExternalStore } from 'react';
import { appStore, selectActiveEncounter } from '../store/appStore';
import { cloudEnabled, publishRoom, type CloudStatus } from './cloud';
import { createRoomCode, normalizeRoomCode } from './roomCode';

const ROOM_KEY = 'ragna-ultima:room';
const PUBLISH_DELAY_MS = 150;
const RETRY_MS = 3000;

interface PublisherState {
  roomId: string;
  status: CloudStatus;
}

const loadRoom = () => normalizeRoomCode(localStorage.getItem(ROOM_KEY) ?? '') ?? saveRoom(createRoomCode());
const saveRoom = (roomId: string) => {
  localStorage.setItem(ROOM_KEY, roomId);
  return roomId;
};

let state: PublisherState = { roomId: cloudEnabled ? loadRoom() : '', status: 'connecting' };
const listeners = new Set<() => void>();
const setState = (patch: Partial<PublisherState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let timer: ReturnType<typeof setTimeout> | undefined;
let lastSent: unknown;

/** Envia o encontro ativo para a sala; em caso de erro, tenta de novo em alguns segundos. */
const schedule = (delay = PUBLISH_DELAY_MS, force = false) => {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const encounter = selectActiveEncounter(appStore.getState()) ?? null;
    if (!force && encounter === lastSent) return;
    const roomId = state.roomId;
    try {
      await publishRoom(roomId, { encounter });
      lastSent = encounter;
      if (roomId === state.roomId) setState({ status: 'online' });
    } catch {
      setState({ status: 'offline' });
      schedule(RETRY_MS, true);
    }
  }, delay);
};

let users = 0;
let stop = () => {};

/** Liga o envio enquanto houver um painel do mestre aberto. */
function start() {
  if (!cloudEnabled || users++ > 0) return;
  const unsubscribe = appStore.subscribe(() => schedule());
  const onOnline = () => schedule(0, true);
  window.addEventListener('online', onOnline);
  schedule(0, true);
  stop = () => {
    unsubscribe();
    window.removeEventListener('online', onOnline);
    clearTimeout(timer);
  };
}

function release() {
  if (cloudEnabled && --users === 0) stop();
}

/** Troca o código (o telão antigo deixa de receber). */
export function newRoom() {
  setState({ roomId: saveRoom(createRoomCode()), status: 'connecting' });
  schedule(0, true);
}

export function useRoomPublisher(): PublisherState {
  useEffect(() => {
    start();
    return release;
  }, []);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}

/** Link do telão já apontando para a sala. */
export const playerScreenUrl = (roomId: string) => `${location.origin}${location.pathname}#/telao?sala=${roomId}`;
