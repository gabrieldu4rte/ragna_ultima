/**
 * NPCs de /sprite-bank/npcs: `<nome>.png` é o sprite na cena e `<nome>_portrait.png` o retrato exibido
 * no telão. `npcs.json` (opcional) dá o nome exibido: { "lime": { "label": "Lime" } }.
 */
export interface NpcEntry {
  /** Nome do arquivo sem extensão, guardado no encontro. */
  id: string;
  label: string;
  spriteUrl: string;
  portraitUrl: string | null;
}

interface NpcMeta {
  label?: string;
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
    return { id, label: meta.label || titleCase(id), spriteUrl, portraitUrl: byName.get(`${id}${PORTRAIT_SUFFIX}`) ?? null };
  })
  .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

export const findNpc = (id: string | null | undefined): NpcEntry | undefined => (id ? npcs.find((n) => n.id === id) : undefined);
