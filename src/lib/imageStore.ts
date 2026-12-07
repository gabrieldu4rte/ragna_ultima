/**
 * Imagens enviadas pelo mestre ficam no IndexedDB (sem o limite de ~5 MB do localStorage).
 * O estado guarda apenas a referência `idb:<id>`.
 */
import { idbRequest, STORES } from './idb';

export const IDB_PREFIX = 'idb:';

const run = <T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> =>
  idbRequest(STORES.images, mode, op);

export const isIdbRef = (src: string): boolean => src.startsWith(IDB_PREFIX);

export const putImage = async (id: string, blob: Blob): Promise<string> => {
  await run('readwrite', (s) => s.put(blob, id));
  return `${IDB_PREFIX}${id}`;
};

export const deleteImage = (ref: string): Promise<undefined> =>
  run('readwrite', (s) => s.delete(ref.slice(IDB_PREFIX.length)));

export const getImage = (ref: string): Promise<Blob | undefined> =>
  run<Blob | undefined>('readonly', (s) => s.get(ref.slice(IDB_PREFIX.length)) as IDBRequest<Blob | undefined>);

/** Cache de object URLs compartilhado entre componentes, para não recriar a cada render. */
const urlCache = new Map<string, Promise<string | null>>();

export const resolveImageUrl = (src: string): Promise<string | null> => {
  if (!isIdbRef(src)) return Promise.resolve(src || null);
  let cached = urlCache.get(src);
  if (!cached) {
    cached = getImage(src)
      .then((blob) => (blob ? URL.createObjectURL(blob) : null))
      .catch(() => null);
    urlCache.set(src, cached);
  }
  return cached;
};

/** Lê dimensões naturais de uma imagem (útil para sugerir a grade de quadros). */
export const readImageSize = (url: string): Promise<{ width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = reject;
    img.src = url;
  });
