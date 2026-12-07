import { useSyncExternalStore } from 'react';
import type { BankCategory, BankEntry } from './types';
import { idbRequest, STORES } from '../lib/idb';
import { deleteImage, putImage } from '../lib/imageStore';
import { createId } from '../lib/id';
import { nameFromFile } from './naming';

/**
 * Banco local: sprites importados pelo navegador (ficam no IndexedDB desta máquina).
 * Exposto como store externo para que qualquer componente reaja a importações/remoções.
 */
let entries: BankEntry[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const CHANNEL = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('fabula-rag:bank') : null;

const emit = (next: BankEntry[]) => {
  entries = [...next].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  listeners.forEach((l) => l());
};

const reload = async () => {
  const all = await idbRequest<BankEntry[]>(STORES.bank, 'readonly', (s) => s.getAll() as IDBRequest<BankEntry[]>);
  loaded = true;
  emit(all);
};

// Outras abas (ex.: telão) recarregam quando o banco muda.
CHANNEL?.addEventListener('message', () => void reload());

const notifyOthers = () => CHANNEL?.postMessage('changed');

export const subscribeLocalBank = (listener: () => void) => {
  listeners.add(listener);
  if (!loaded) void reload().catch((error) => console.error('Falha ao ler o banco local', error));
  return () => listeners.delete(listener);
};

export const useLocalBank = (): BankEntry[] => useSyncExternalStore(subscribeLocalBank, () => entries);

export async function importFiles(files: Iterable<File>, category: BankCategory): Promise<number> {
  const created: BankEntry[] = [];
  for (const file of files) {
    if (!file.type.startsWith('image/')) continue;
    const id = createId();
    const src = await putImage(id, file);
    const entry: BankEntry = { id: `local:${id}`, name: nameFromFile(file.name), category, src, settings: {}, mime: file.type, origin: 'local' };
    await idbRequest(STORES.bank, 'readwrite', (s) => s.put(entry, entry.id));
    created.push(entry);
  }
  if (created.length) {
    emit([...entries, ...created]);
    notifyOthers();
  }
  return created.length;
}

export async function updateLocalEntry(entry: BankEntry): Promise<void> {
  await idbRequest(STORES.bank, 'readwrite', (s) => s.put(entry, entry.id));
  emit(entries.map((e) => (e.id === entry.id ? entry : e)));
  notifyOthers();
}

/**
 * Remove a entrada do banco. A imagem é mantida no IndexedDB porque fichas existentes
 * podem continuar a referenciá-la.
 */
export async function removeLocalEntry(entry: BankEntry, { deleteFile = false } = {}): Promise<void> {
  await idbRequest(STORES.bank, 'readwrite', (s) => s.delete(entry.id));
  if (deleteFile) await deleteImage(entry.src);
  emit(entries.filter((e) => e.id !== entry.id));
  notifyOthers();
}
