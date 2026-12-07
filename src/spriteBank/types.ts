import type { SpriteConfig } from '../domain/types';

export type BankCategory = 'class' | 'monster';

/** Ajustes de animação opcionais; o que faltar é estimado a partir da imagem. */
export type BankSpriteSettings = Partial<Omit<SpriteConfig, 'src'>>;

export interface BankEntry {
  id: string;
  name: string;
  category: BankCategory;
  /** URL resolvível pelo app (asset do build ou `idb:`). */
  src: string;
  settings: BankSpriteSettings;
  /** Tipo MIME, quando conhecido (imagens importadas não têm extensão na URL). */
  mime?: string;
  /** `bundled`: arquivo em /sprite-bank (vai no build). `local`: importado neste navegador. */
  origin: 'bundled' | 'local';
}

export const CATEGORY_LABEL: Record<BankCategory, string> = {
  class: 'Classes',
  monster: 'Monstros',
};
