import { useEffect, useState } from 'react';
import type { SpriteConfig } from '../domain/types';
import { readImageSize, resolveImageUrl } from '../lib/imageStore';
import { guessSpriteConfig } from './guess';
import type { BankEntry } from './types';

/** SpriteConfig de pré-visualização (URL já resolvida e escala ajustada à miniatura). */
export function useEntryPreview(entry: BankEntry, box: number): SpriteConfig | null | 'error' {
  const [preview, setPreview] = useState<SpriteConfig | null | 'error'>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const url = await resolveImageUrl(entry.src);
      if (!url) throw new Error('missing');
      const size = await readImageSize(url);
      const isGif = entry.mime === 'image/gif' || /\.gif($|\?)/i.test(entry.src);
      const config = guessSpriteConfig(url, size, entry.settings, isGif);
      const fit = Math.min(2, box / config.frameWidth, box / config.frameHeight);
      if (!cancelled) setPreview({ ...config, scale: fit, flip: false });
    })().catch(() => !cancelled && setPreview('error'));
    return () => {
      cancelled = true;
    };
  }, [entry, box]);

  return preview;
}
