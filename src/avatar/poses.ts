import type { Frame, SheetRow } from './segment';

export type Pose = 'idle' | 'attack' | 'cast' | 'hurt' | 'dead';

export interface BodyAnimations {
  idle: Frame;
  attack: Frame[];
  hurt: Frame;
  dead: Frame;
}

export interface HeadFrames {
  front: Frame;
  dead: Frame;
}

export const ATTACK_FPS = 8;
export const POSE_HOLD_MS = 280;
export const HURT_MS = 450;
export const CAST_MS = 1100;

/**
 * Convenções das folhas de corpo de RO (direção frente-esquerda, que encara os inimigos):
 * - linha 0: "parado" em 5 direções (índice 1 = frente-esquerda), sentado, e o grupo dano/KO;
 * - dano/KO: último grupo das linhas 0–2 que termina com um corpo deitado;
 * - ataque: último grupo (≥ 4 quadros, sem corpo deitado) a partir da linha 2.
 */
export function resolveBodyAnimations(rows: SheetRow[]): BodyAnimations | null {
  const first = rows[0];
  const idle = first?.frames[1] ?? first?.frames[0];
  if (!idle) return null;

  const isLying = (f: Frame) => f.w > f.h * 1.05 && f.h < idle.h * 0.8;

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

  let attack = [idle];
  for (const row of rows.slice(2, 6)) {
    if (row.groups.length < 2) continue;
    const group = row.groups[row.groups.length - 1]!;
    if (group.length >= 4 && !group.some(isLying)) {
      attack = group;
      break;
    }
  }

  return { idle, attack, hurt, dead };
}

/** Folhas de cabeça: cada linha é um penteado; quadro 1 = frente-esquerda, 13 = deitado. */
export function resolveHeadFrames(rows: SheetRow[], style: number): HeadFrames | null {
  const row = rows[Math.min(Math.max(0, style), rows.length - 1)];
  if (!row) return null;
  const front = row.frames[1] ?? row.frames[0];
  if (!front) return null;
  return { front, dead: row.frames[13] ?? front };
}

export const attackDurationMs = (frames: number) => (frames / ATTACK_FPS) * 1000 + POSE_HOLD_MS;
