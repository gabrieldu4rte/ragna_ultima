import type { SpriteConfig } from '../domain/types';
import type { BankSpriteSettings } from './types';

const DEFAULTS = { fps: 6, offsetX: 0, offsetY: 0, scale: 2, flip: false } as const;

/**
 * Estima a grade de quadros quando o banco não informa:
 * - GIF animado: 1 quadro (o próprio navegador anima o GIF);
 * - folha horizontal (largura ≥ 2× altura): quadros quadrados com a altura da imagem;
 * - qualquer outra: imagem inteira como quadro único.
 */
export function guessSpriteConfig(
  src: string,
  size: { width: number; height: number },
  settings: BankSpriteSettings = {},
  isGif = /\.gif($|\?)/i.test(src),
): SpriteConfig {
  const strip = !isGif && size.width >= size.height * 2;
  const frameHeight = settings.frameHeight ?? size.height;
  const frameWidth = settings.frameWidth ?? (strip ? frameHeight : size.width);
  const frameCount = settings.frameCount ?? (strip ? Math.max(1, Math.floor(size.width / frameWidth)) : 1);
  // Sprites pequenos de RO (~40–120 px) ficam bem com escala 2; folhas grandes, 1.
  const scale = settings.scale ?? (frameHeight > 160 ? 1 : DEFAULTS.scale);

  return {
    ...DEFAULTS,
    ...settings,
    src,
    frameWidth,
    frameHeight,
    frameCount,
    scale,
  };
}
