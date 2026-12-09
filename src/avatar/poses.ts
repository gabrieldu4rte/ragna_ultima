import type { Frame, PixelData, Point, SheetRow } from './segment';
import { colorHistogram, findNeckBySkin, histogramSimilarity, trackNeck } from './neck';

export type Pose = 'idle' | 'attack' | 'cast' | 'hurt' | 'dead';

export interface BodyAnimations {
  /** Pose de batalha (balanço em loop). */
  ready: Frame[];
  attack: Frame[];
  hurt: Frame;
  dead: Frame;
}

/** Escolha manual de um grupo da folha: linha e índice do grupo (negativo conta do fim). */
export interface GroupRef {
  /** Linha + grupo escolhem um grupo manualmente; sem eles, vale a detecção automática. */
  row?: number;
  group?: number;
  /** Espelha o grupo (para quadros que olham para o lado oposto). */
  flip?: boolean;
}

export interface RigOverrides {
  ready?: GroupRef;
  attack?: GroupRef;
  /** Desloca a cabeça (em pixels da folha, já na direção exibida) nas poses de pé. */
  neckOffset?: { x?: number; y?: number };
  /** Ajuste adicional da cabeça só nos quadros de ataque (somado a `neckOffset`). */
  attackNeckOffset?: { x?: number; y?: number };
  /** Ajuste por quadro do ataque, na ordem da animação (somado aos anteriores). */
  attackFrameOffsets?: Array<{ x?: number; y?: number }>;
  /** Ajuste adicional da cabeça só na pose de dano (somado a `neckOffset`). */
  hurtNeckOffset?: { x?: number; y?: number };
  /** Centro da cabeça deitada no KO em relação ao toco do pescoço (padrão: DEFAULT_DEAD_HEAD_OFFSET). */
  deadHeadOffset?: { x?: number; y?: number };
}

/** Animações do corpo + ponto do pescoço de cada quadro usado. */
export interface BodyRig extends BodyAnimations {
  neck: Map<Frame, Point>;
  /** Quadros desenhados espelhados. */
  flipped: Set<Frame>;
  /** Ajuste manual da cabeça por quadro (poses de pé), na direção exibida. */
  offsets: Map<Frame, Point>;
  /** Centro da cabeça deitada em relação ao pescoço no KO. */
  deadHeadOffset: Point;
}

export interface HeadFrames {
  front: Frame;
  dead: Frame;
}

export const READY_FPS = 6;
export const ATTACK_FPS = 9;
export const POSE_HOLD_MS = 280;
export const HURT_MS = 450;
export const CAST_MS = 1100;

const WALK_ROWS = 5;
const READY_ROW = 6;

const sizeVariance = (g: Frame[]) => {
  const sd = (xs: number[]) => {
    const m = xs.reduce((a, b) => a + b, 0) / xs.length;
    return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
  };
  return sd(g.map((f) => f.w)) + sd(g.map((f) => f.h));
};

/** Grupos de ação (exclui o primeiro grupo das linhas de caminhada). */
const actionGroups = (rows: SheetRow[], from: number) =>
  rows.flatMap((row, r) => (r < from ? [] : row.groups.map((g, gi) => ({ r, g, isWalk: r <= WALK_ROWS && gi === 0 })))).filter((c) => !c.isWalk);

/**
 * Convenções das folhas de corpo de RO (direção frente-esquerda, que encara os inimigos):
 * - linha 0: "parado" em 5 direções (índice 1 = frente-esquerda) e 4 = costas;
 * - pose de batalha: grupo de 5–8 quadros quase iguais (balanço), na linha 6;
 * - ataque: grupo de 4–9 quadros, todos de frente e de pé, com mais movimento (linha 4 preferida);
 * - dano/KO: último grupo das linhas 0–2 que termina com o corpo deitado.
 * `pixels` permite distinguir frente/costas pela cor e rastrear o pescoço.
 */
export function resolveBodyAnimations(rows: SheetRow[], pixels?: PixelData, overrides: RigOverrides = {}): BodyAnimations | null {
  const pickRef = (ref?: GroupRef) => {
    if (ref?.row === undefined || ref.group === undefined) return undefined;
    const groups = rows[ref.row]?.groups;
    return groups?.[ref.group < 0 ? groups.length + ref.group : ref.group];
  };

  const stand = rows[0]?.frames;
  const idle = stand?.[1] ?? stand?.[0];
  if (!idle) return null;
  const back = stand?.[4];

  const isLying = (f: Frame) => f.w > f.h * 1.05 && f.h < idle.h * 0.8;
  const isUpright = (f: Frame) => f.h >= idle.h * 0.85 && f.w <= idle.w * 1.6;

  // Frente x costas: semelhança de cores com o "parado" de frente versus o de costas (> 0 = frente).
  const frontScore = ((): ((f: Frame) => number) => {
    if (!pixels || !back) return () => 1;
    const hFront = colorHistogram(pixels, idle);
    const hBack = colorHistogram(pixels, back);
    return (f) => {
      const h = colorHistogram(pixels, f);
      return histogramSimilarity(h, hFront) - histogramSimilarity(h, hBack);
    };
  })();
  const isFront = (f: Frame) => frontScore(f) > 0;
  const meanFront = (g: Frame[]) => g.reduce((s, f) => s + frontScore(f), 0) / g.length;

  // Pose de batalha: na linha 6 (de frente por convenção); fora dela, exige que seja de frente.
  const swayGroups = (groups: Frame[][]) => groups.filter((g) => g.length >= 5 && g.length <= 8 && g.every(isUpright));
  const inReadyRow = swayGroups(rows[READY_ROW]?.groups ?? []);
  const pool = inReadyRow.length ? inReadyRow : swayGroups(actionGroups(rows, 4).map(({ g }) => g)).filter((g) => meanFront(g) > 0);
  const ready = pickRef(overrides.ready) ?? [...pool].sort((a, b) => sizeVariance(a) - sizeVariance(b))[0] ?? [idle];

  // Dano / KO
  let hurt = idle;
  let dead = idle;
  for (const row of rows.slice(0, 3)) {
    const group = row.groups[row.groups.length - 1] ?? [];
    const last = group[group.length - 1];
    if (last && isLying(last)) {
      dead = last;
      const before = group[group.length - 2];
      if (before && !isLying(before)) hurt = before;
      break;
    }
  }

  // Ataque: estrito (todos de frente) e, se nada servir, pela média.
  const attackPool = actionGroups(rows, 4).filter(({ g }) => g !== ready && g.length >= 4 && g.length <= 9 && !g.some(isLying));
  const pick = (ok: (g: Frame[]) => boolean) =>
    attackPool
      .filter(({ g }) => ok(g))
      .map(({ r, g }) => ({ g, score: sizeVariance(g) + (r === 4 ? 15 : 0) }))
      .sort((a, b) => b.score - a.score)[0]?.g;
  const attack = pickRef(overrides.attack) ?? pick((g) => g.every(isFront)) ?? pick((g) => meanFront(g) > 0) ?? [idle];

  return { ready, attack, hurt, dead };
}

export function resolveBodyRig(rows: SheetRow[], pixels: PixelData, overrides?: RigOverrides): BodyRig | null {
  const anims = resolveBodyAnimations(rows, pixels, overrides);
  if (!anims) return null;
  const reference = anims.ready[0]!;
  // O pescoço do quadro de referência vem da cor de pele (ombreiras e capuzes podem ficar mais altos).
  const start = findNeckBySkin(pixels, reference) ?? reference.top;
  const neck = trackNeck(pixels, reference, anims.ready, start);
  for (const [frame, point] of trackNeck(pixels, reference, anims.attack, start)) if (!neck.has(frame)) neck.set(frame, point);
  // Dano e KO mudam muito a pose: detecção direta, com rastreamento como reserva.
  neck.set(anims.hurt, findNeckBySkin(pixels, anims.hurt) ?? trackNeck(pixels, reference, [anims.hurt], start).get(anims.hurt)!);
  // KO: o corpo fica deitado na diagonal (pés embaixo à esquerda), com o pescoço no ponto mais alto.
  // A cor de pele não serve aqui — roupas rosadas (ex.: Arruaceiro) passam no teste de pele.
  if (anims.dead !== anims.hurt) neck.set(anims.dead, anims.dead.top);
  const flipped = new Set<Frame>();
  if (overrides?.ready?.flip) anims.ready.forEach((f) => flipped.add(f));
  if (overrides?.attack?.flip) anims.attack.forEach((f) => flipped.add(f));
  const base = { x: overrides?.neckOffset?.x ?? 0, y: overrides?.neckOffset?.y ?? 0 };
  const extra = { x: overrides?.attackNeckOffset?.x ?? 0, y: overrides?.attackNeckOffset?.y ?? 0 };
  const offsets = new Map<Frame, Point>();
  for (const f of anims.ready) offsets.set(f, base);
  const hurt = overrides?.hurtNeckOffset;
  if (!offsets.has(anims.hurt)) offsets.set(anims.hurt, { x: base.x + (hurt?.x ?? 0), y: base.y + (hurt?.y ?? 0) });
  anims.attack.forEach((f, i) => {
    const frame = overrides?.attackFrameOffsets?.[i];
    offsets.set(f, { x: base.x + extra.x + (frame?.x ?? 0), y: base.y + extra.y + (frame?.y ?? 0) });
  });
  const deadHeadOffset = {
    x: overrides?.deadHeadOffset?.x ?? DEFAULT_DEAD_HEAD_OFFSET.x,
    y: overrides?.deadHeadOffset?.y ?? DEFAULT_DEAD_HEAD_OFFSET.y,
  };
  return { ...anims, neck, flipped, offsets, deadHeadOffset };
}

export const HEAD_FRONT_COL = 1;
export const HEAD_DEAD_COL = 13;
/** Colunas alinhadas pelo rosto (a cabeça deitada mostra pouco rosto e usa posição fixa). */
export const HEAD_COLS = [HEAD_FRONT_COL] as const;
export const DEFAULT_DEAD_HEAD_OFFSET: Point = { x: 2, y: -4 };

/** Folhas de cabeça: cada linha é um penteado; quadro 1 = frente-esquerda, 13 = deitado. */
export function resolveHeadFrames(rows: SheetRow[], style: number): HeadFrames | null {
  const row = rows[Math.min(Math.max(0, style), rows.length - 1)];
  if (!row) return null;
  const front = row.frames[HEAD_FRONT_COL] ?? row.frames[0];
  if (!front) return null;
  return { front, dead: row.frames[HEAD_DEAD_COL] ?? front };
}

export const attackDurationMs = (frames: number) => (frames / ATTACK_FPS) * 1000 + POSE_HOLD_MS;
