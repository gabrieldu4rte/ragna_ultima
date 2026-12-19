/**
 * NPCs de /sprite-bank/npcs: `<nome>.png` é o sprite na cena e `<nome>_portrait.png` o retrato exibido
 * no telão. `npcs.json` (opcional) dá o nome exibido e a escala do retrato:
 * { "lime": { "label": "Lime" }, "payon_guard": { "portraitScale": 1.25 } }.
 */
export interface NpcEntry {
  /** Nome do arquivo sem extensão, guardado no encontro. */
  id: string;
  label: string;
  spriteUrl: string;
  portraitUrl: string | null;
  /** Multiplica o tamanho do retrato no telão (1 = padrão), para igualar artes com mais margem. */
  portraitScale: number;
}

interface NpcMeta {
  label?: string;
  portraitScale?: number;
}

const PORTRAIT_SUFFIX = '_portrait';

const files = import.meta.glob<string>('/sprite-bank/npcs/*.{png,gif,webp}', { eager: true, query: '?url', import: 'default' });
const metaFiles = import.meta.glob<Record<string, NpcMeta | string>>('/sprite-bank/npcs/npcs.json', { eager: true, import: 'default' });
const META = Object.values(metaFiles)[0] ?? {};

const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
const titleCase = (name: string) => name.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

const byName = new Map(Object.entries(files).map(([path, url]) => [baseName(path), url]));

export const npcs: NpcEntry[] = [...byName.entries()]
  .filter(([name]) => !name.endsWith(PORTRAIT_SUFFIX))
  .map(([id, spriteUrl]) => {
    const raw = META[id];
    const meta = typeof raw === 'object' ? raw : {};
    const scale = meta.portraitScale;
    return {
      id,
      label: meta.label || titleCase(id),
      spriteUrl,
      portraitUrl: byName.get(`${id}${PORTRAIT_SUFFIX}`) ?? null,
      portraitScale: typeof scale === 'number' && scale > 0 ? scale : 1,
    };
  })
  .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

export const findNpc = (id: string | null | undefined): NpcEntry | undefined => (id ? npcs.find((n) => n.id === id) : undefined);
