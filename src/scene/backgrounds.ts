/** Cenários fixos de /sprite-bank/backgrounds, com a faixa de chão onde as unidades pisam. */
export interface Floor {
  /** Linha dos pés mais ao fundo, em fração da altura da cena. */
  top: number;
  /** Linha dos pés mais à frente. */
  bottom: number;
}

/** Luz animada sobre o cenário (posição em fração da cena; tamanho em fração da altura). */
export interface SceneLight {
  x: number;
  y: number;
  size: number;
  color: string;
  /** flicker = chama/lanterna (tremula); wisp = fogo-fátuo (pulsa e flutua). */
  kind: 'flicker' | 'wisp';
}

/** Faixa de névoa que deriva devagar na horizontal. */
export interface SceneMist {
  y: number;
  height: number;
  color: string;
}

export interface BackgroundEntry {
  /** Nome do arquivo, guardado no encontro. */
  id: string;
  label: string;
  url: string;
  floor: Floor;
  lights: SceneLight[];
  mists: SceneMist[];
}

interface BackgroundMeta {
  label?: string;
  floorTop?: number;
  floorBottom?: number;
  lights?: SceneLight[];
  mists?: SceneMist[];
}

/** Chão do cenário padrão (céu + campo) e de imagens sem metadados. */
export const DEFAULT_FLOOR: Floor = { top: 0.48, bottom: 0.76 };

const files = import.meta.glob<string>('/sprite-bank/backgrounds/*.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' });
const metaFiles = import.meta.glob<Record<string, BackgroundMeta | string>>('/sprite-bank/backgrounds/backgrounds.json', { eager: true, import: 'default' });
const META = Object.values(metaFiles)[0] ?? {};

const titleCase = (file: string) =>
  file
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

export const backgrounds: BackgroundEntry[] = Object.entries(files)
  .map(([path, url]) => {
    const id = path.slice(path.lastIndexOf('/') + 1);
    const raw = META[id];
    const meta = typeof raw === 'object' ? raw : {};
    return {
      id,
      label: meta.label || titleCase(id),
      url,
      floor: { top: meta.floorTop ?? DEFAULT_FLOOR.top, bottom: meta.floorBottom ?? DEFAULT_FLOOR.bottom },
      lights: meta.lights ?? [],
      mists: meta.mists ?? [],
    };
  })
  .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

export const findBackground = (id: string | null | undefined): BackgroundEntry | undefined =>
  id ? backgrounds.find((b) => b.id === id) : undefined;
