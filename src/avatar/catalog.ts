import type { AvatarConfig } from '../domain/types';

/**
 * Catálogo de peças de personagem descoberto a partir dos nomes de arquivo em /sprite-bank/classes:
 *   "... Classes (Male) - Knight.png"           → corpo
 *   "... Heads (Male _ Original) - Red.png"     → família de cabeças "Male _ Original", cor "Red"
 * Novas classes, cores ou famílias (ex.: Female) entram só adicionando arquivos.
 */
export const PART_FILE_RE = /(Classes|Heads)\s*\(([^)]+)\)\s*-\s*([^/]+?)\.png$/i;

const files = import.meta.glob<string>('/sprite-bank/classes/*.png', { eager: true, query: '?url', import: 'default' });

export interface BodyPart {
  id: string;
  /** Nome original da classe (ex.: "Knight"). */
  name: string;
  /** Nome exibido (ex.: "Cavaleiro"). */
  label: string;
  variant: string;
  url: string;
}

export interface HairColor {
  name: string;
  label: string;
  swatch: string;
  url: string;
}

export interface HeadFamily {
  id: string;
  label: string;
  colors: HairColor[];
}

/** Nomes das classes como no bRO. */
const CLASS_LABELS: Record<string, string> = {
  Novice: 'Aprendiz',
  Swordman: 'Espadachim',
  Mage: 'Mago',
  Archer: 'Arqueiro',
  Acolyte: 'Noviço',
  Merchant: 'Mercador',
  Thief: 'Gatuno',
  Knight: 'Cavaleiro',
  Crusader: 'Templário',
  Wizard: 'Bruxo',
  Sage: 'Sábio',
  Hunter: 'Caçador',
  Bard: 'Bardo',
  Dancer: 'Odalisca',
  Priest: 'Sacerdote',
  Monk: 'Monge',
  Blacksmith: 'Ferreiro',
  Alchemist: 'Alquimista',
  Assassin: 'Mercenário',
  Rogue: 'Arruaceiro',
};

const COLOR_INFO: Record<string, { label: string; swatch: string }> = {
  black: { label: 'Preto', swatch: '#2b2630' },
  red: { label: 'Vermelho', swatch: '#e0605a' },
  yellow: { label: 'Loiro', swatch: '#f2d16b' },
  white: { label: 'Branco', swatch: '#ecebf2' },
  green: { label: 'Verde', swatch: '#6dbb6a' },
  blue: { label: 'Azul', swatch: '#5b8fe0' },
  purple: { label: 'Roxo', swatch: '#9a6ad1' },
  brown: { label: 'Castanho', swatch: '#8a5a3c' },
  orange: { label: 'Laranja', swatch: '#ee9a4a' },
  pink: { label: 'Rosa', swatch: '#f29ac0' },
  gray: { label: 'Cinza', swatch: '#9a9aa8' },
  grey: { label: 'Cinza', swatch: '#9a9aa8' },
};

const VARIANT_LABELS: Record<string, string> = { male: 'Masculino', female: 'Feminino' };

/** "Male _ Original" → "Masculino · Original". */
const familyLabel = (variant: string) =>
  variant
    .split(/\s*_\s*/)
    .map((part) => VARIANT_LABELS[part.toLowerCase()] ?? part)
    .join(' · ');

const byLabel = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label, 'pt-BR');

function buildCatalog() {
  const bodies: BodyPart[] = [];
  const families = new Map<string, HeadFamily>();

  for (const [path, url] of Object.entries(files)) {
    const match = PART_FILE_RE.exec(path);
    if (!match) continue;
    const [, kind, variant, name] = match as unknown as [string, string, string, string];
    if (kind.toLowerCase() === 'classes') {
      bodies.push({ id: `${variant}/${name}`, name, label: CLASS_LABELS[name] ?? name, variant, url });
    } else {
      const family = families.get(variant) ?? { id: variant, label: familyLabel(variant), colors: [] };
      const info = COLOR_INFO[name.toLowerCase()];
      family.colors.push({ name, label: info?.label ?? name, swatch: info?.swatch ?? '#888', url });
      families.set(variant, family);
    }
  }

  const headFamilies = [...families.values()].sort(byLabel);
  headFamilies.forEach((f) => f.colors.sort(byLabel));
  return { bodies: bodies.sort(byLabel), headFamilies };
}

export const { bodies, headFamilies } = buildCatalog();

export const findBody = (id: string) => bodies.find((b) => b.id === id);

export const findHeadUrl = (familyId: string, color: string): string | undefined =>
  headFamilies.find((f) => f.id === familyId)?.colors.find((c) => c.name === color)?.url;

export const hasAvatarParts = (): boolean => bodies.length > 0 && headFamilies.length > 0;

/** Avatar inicial; `null` se as folhas não estiverem no projeto. */
export function createDefaultAvatar(className?: string, hair?: { color?: string; style?: number }): AvatarConfig | null {
  const body = bodies.find((b) => b.name === className) ?? bodies[0];
  // Prefere a família mais completa (mais cores).
  const family = [...headFamilies].sort((a, b) => b.colors.length - a.colors.length)[0];
  if (!body || !family) return null;
  const color = family.colors.find((c) => c.name === hair?.color) ?? family.colors[0]!;
  return {
    bodyId: body.id,
    headFamily: family.id,
    hairColor: color.name,
    hairStyle: hair?.style ?? 0,
    headOffsetX: 0,
    headOffsetY: 0,
    scale: 1.25,
  };
}
