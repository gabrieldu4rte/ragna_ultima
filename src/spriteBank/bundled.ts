import type { BankCategory, BankEntry, BankSpriteSettings } from './types';
import { baseName, nameFromFile, stripExtension } from './naming';
import { PART_FILE_RE } from '../avatar/catalog';

/**
 * Banco embutido: qualquer imagem colocada em /sprite-bank/classes ou /sprite-bank/monsters
 * vira uma entrada automaticamente. Um arquivo .json de mesmo nome (opcional) define a animação
 * e/ou o nome de exibição, ex.: poring.json → { "name": "Poring", "frameWidth": 40, "frameCount": 4 }.
 */
const images = import.meta.glob<string>('/sprite-bank/{classes,monsters}/*.{png,gif,webp,svg,PNG,GIF,WEBP,SVG}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const sidecars = import.meta.glob<BankSpriteSettings & { name?: string }>('/sprite-bank/{classes,monsters}/*.json', {
  eager: true,
  import: 'default',
});

const FOLDER_CATEGORY: Record<string, BankCategory> = { classes: 'class', monsters: 'monster' };

export const bundledEntries: BankEntry[] = Object.entries(images)
  .map(([path, url]): BankEntry | null => {
    const category = FOLDER_CATEGORY[path.split('/')[2] ?? ''];
    // Folhas de corpo/cabeça são peças de avatar, não sprites avulsos.
    if (!category || PART_FILE_RE.test(path)) return null;
    const { name, ...settings } = sidecars[`${stripExtension(path)}.json`] ?? {};
    return {
      id: `bundled:${path}`,
      name: name ?? nameFromFile(baseName(path)),
      category,
      src: url,
      settings,
      origin: 'bundled',
    };
  })
  .filter((e): e is BankEntry => e !== null)
  .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
