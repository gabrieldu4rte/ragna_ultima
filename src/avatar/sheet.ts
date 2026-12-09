import { useCallback, useEffect, useState } from 'react';
import { segmentSheet, type PixelData, type SheetRow } from './segment';
import { resolveBodyRig, HEAD_COLS, type BodyRig, type RigOverrides } from './poses';
import { alignHeadFrame, type Offset } from './headAlign';
import { headFamilies } from './catalog';

/** Ajustes manuais opcionais por classe (sprite-bank/classes/rig-overrides.json). */
const overrideFiles = import.meta.glob<Record<string, RigOverrides>>('/sprite-bank/classes/rig-overrides.json', { eager: true, import: 'default' });
const RIG_OVERRIDES: Record<string, RigOverrides> = Object.values(overrideFiles)[0] ?? {};

export interface Sheet {
  image: HTMLImageElement;
  rows: SheetRow[];
}

export interface BodySheet extends Sheet {
  rig: BodyRig | null;
}

export interface HeadSheet extends Sheet {
  /** Deslocamento de cada penteado em relação ao penteado 0, por coluna: `${style}:${col}`. */
  align: Map<string, Offset>;
}

async function readImage(url: string): Promise<{ image: HTMLImageElement; pixels: PixelData }> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D indisponível');
  ctx.drawImage(image, 0, 0);
  return { image, pixels: ctx.getImageData(0, 0, canvas.width, canvas.height) };
}

/**
 * Cada folha é carregada e analisada uma única vez por sessão (compartilhada entre unidades).
 * Os pixels são descartados após a análise; só a imagem e os metadados ficam em memória.
 */
function cached<T>(cache: Map<string, Promise<T>>, url: string, load: (url: string) => Promise<T>): Promise<T> {
  let pending = cache.get(url);
  if (!pending) {
    pending = load(url);
    pending.catch(() => cache.delete(url));
    cache.set(url, pending);
  }
  return pending;
}

const sheets = new Map<string, Promise<Sheet>>();
const bodies = new Map<string, Promise<BodySheet>>();
const heads = new Map<string, Promise<HeadSheet>>();

export const loadSheet = (url: string): Promise<Sheet> =>
  cached(sheets, url, async (u) => {
    const { image, pixels } = await readImage(u);
    return { image, rows: segmentSheet(pixels) };
  });

/** `className` seleciona os ajustes manuais (ex.: "Monk"). */
export const loadBodySheet = (url: string, className = ''): Promise<BodySheet> =>
  cached(bodies, url, async (u) => {
    const { image, pixels } = await readImage(u);
    const rows = segmentSheet(pixels);
    return { image, rows, rig: resolveBodyRig(rows, pixels, RIG_OVERRIDES[className]) };
  });

export const loadHeadSheet = (url: string): Promise<HeadSheet> =>
  cached(heads, url, async (u) => {
    const { image, pixels } = await readImage(u);
    const rows = segmentSheet(pixels);
    const align = new Map<string, Offset>();
    rows.forEach((_, style) => HEAD_COLS.forEach((col) => align.set(`${style}:${col}`, alignHeadFrame(pixels, rows, style, col))));
    return { image, rows, align };
  });

function useLoaded<T>(url: string | undefined, load: (url: string) => Promise<T>): T | null {
  const [loaded, setLoaded] = useState<{ url: string; value: T } | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    load(url)
      .then((value) => !cancelled && setLoaded({ url, value }))
      .catch((error) => console.error(`Falha ao carregar folha ${url}`, error));
    return () => {
      cancelled = true;
    };
  }, [url, load]);

  return url && loaded?.url === url ? loaded.value : null;
}

/**
 * Alinhamento de penteados compartilhado por todas as cores de um conjunto de cabeças.
 * O rosto é o mesmo em todas as cores, então o deslocamento é do penteado, não da cor; quando a
 * comparação de rosto diverge entre cores (cabelo cobrindo o rosto), vence o valor mais frequente.
 */
const familyAlignments = new Map<string, Promise<Map<string, Offset>>>();

export const loadHeadAlignment = (familyId: string): Promise<Map<string, Offset>> =>
  cached(familyAlignments, familyId, async (id) => {
    const urls = headFamilies.find((f) => f.id === id)?.colors.map((c) => c.url) ?? [];
    const sheets = await Promise.all(urls.map((url) => loadHeadSheet(url)));
    const result = new Map<string, Offset>();
    for (const key of sheets[0]?.align.keys() ?? []) {
      const votes = new Map<string, { offset: Offset; count: number }>();
      for (const sheet of sheets) {
        const offset = sheet.align.get(key);
        if (!offset) continue;
        const id = `${offset.dx},${offset.dy}`;
        votes.set(id, { offset, count: (votes.get(id)?.count ?? 0) + 1 });
      }
      const winner = [...votes.values()].sort((a, b) => b.count - a.count)[0];
      if (winner) result.set(key, winner.offset);
    }
    return result;
  });

export const useSheet = (url: string | undefined) => useLoaded(url, loadSheet);
export const useHeadAlignment = (familyId: string | undefined) => useLoaded(familyId, loadHeadAlignment);
export const useHeadSheet = (url: string | undefined) => useLoaded(url, loadHeadSheet);
export function useBodySheet(url: string | undefined, className: string) {
  const load = useCallback((u: string) => loadBodySheet(u, className), [className]);
  return useLoaded(url, load);
}
