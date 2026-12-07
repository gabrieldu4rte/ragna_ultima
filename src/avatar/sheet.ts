import { useEffect, useState } from 'react';
import { segmentSheet, type SheetRow } from './segment';

export interface Sheet {
  image: HTMLImageElement;
  rows: SheetRow[];
}

/** Cada folha é carregada e fatiada uma única vez por sessão (compartilhada entre unidades). */
const cache = new Map<string, Promise<Sheet>>();

async function load(url: string): Promise<Sheet> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D indisponível');
  ctx.drawImage(image, 0, 0);
  return { image, rows: segmentSheet(ctx.getImageData(0, 0, canvas.width, canvas.height)) };
}

export function loadSheet(url: string): Promise<Sheet> {
  let pending = cache.get(url);
  if (!pending) {
    pending = load(url);
    pending.catch(() => cache.delete(url));
    cache.set(url, pending);
  }
  return pending;
}

export function useSheet(url: string | undefined): Sheet | null {
  const [loaded, setLoaded] = useState<{ url: string; sheet: Sheet } | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    loadSheet(url)
      .then((sheet) => !cancelled && setLoaded({ url, sheet }))
      .catch((error) => console.error(`Falha ao carregar folha ${url}`, error));
    return () => {
      cancelled = true;
    };
  }, [url]);

  return url && loaded?.url === url ? loaded.sheet : null;
}
