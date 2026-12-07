import type { SpriteConfig } from '../domain/types';
import { readImageSize, resolveImageUrl } from '../lib/imageStore';
import { guessSpriteConfig } from './guess';
import type { BankEntry } from './types';

/** Converte uma entrada do banco em SpriteConfig pronto, lendo as dimensões reais da imagem. */
export async function spriteFromEntry(entry: BankEntry): Promise<SpriteConfig> {
  const url = await resolveImageUrl(entry.src);
  if (!url) throw new Error(`Imagem indisponível: ${entry.name}`);
  const size = await readImageSize(url);
  const isGif = entry.mime === 'image/gif' || /\.gif($|\?)/i.test(entry.src);
  return guessSpriteConfig(entry.src, size, entry.settings, isGif);
}
