import type { Pose } from '../avatar/poses';

/** Quadro da folha: retângulo + ponto de apoio (pés/base), ambos em pixels da folha. */
export interface MonsterFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  ax: number;
  ay: number;
}

export interface MonsterRig {
  label: string;
  idleFps?: number;
  attackFps?: number;
  idle: MonsterFrame[];
  attack: MonsterFrame[];
  hurt: MonsterFrame[];
  dead: MonsterFrame[];
}

export interface MonsterEntry {
  /** Nome no arquivo, ex.: "Skeleton (Archer)". */
  id: string;
  label: string;
  url: string;
  rig: MonsterRig;
  idleFps: number;
  attackFps: number;
  /** Caixa de desenho em torno do ponto de apoio, cobrindo todos os quadros. */
  box: { halfWidth: number; top: number; bottom: number };
}

const DEFAULT_IDLE_FPS = 6;
const DEFAULT_ATTACK_FPS = 9;
const FILE_RE = /Enemies - (.+)\.png$/;

const files = import.meta.glob<string>('/sprite-bank/monsters/*.png', { eager: true, query: '?url', import: 'default' });
const rigFiles = import.meta.glob<Record<string, MonsterRig | string>>('/sprite-bank/monsters/monsters.json', { eager: true, import: 'default' });
const RIGS = Object.values(rigFiles)[0] ?? {};

const boxOf = (rig: MonsterRig): MonsterEntry['box'] => {
  const frames = [...rig.idle, ...rig.attack, ...rig.hurt, ...rig.dead];
  let halfWidth = 0;
  let top = 0;
  let bottom = 0;
  for (const f of frames) {
    halfWidth = Math.max(halfWidth, f.ax - f.x, f.x + f.w - f.ax);
    top = Math.max(top, f.ay - f.y);
    bottom = Math.max(bottom, f.y + f.h - f.ay);
  }
  return { halfWidth: Math.ceil(halfWidth), top, bottom };
};

/** Monstros com folha em /sprite-bank/monsters e quadros definidos em monsters.json. */
export const monsters: MonsterEntry[] = Object.entries(files)
  .flatMap(([path, url]) => {
    const id = FILE_RE.exec(path)?.[1];
    const rig = id ? RIGS[id] : undefined;
    if (!id || !rig || typeof rig === 'string' || !rig.idle?.length) return [];
    return [
      {
        id,
        label: rig.label || id,
        url,
        rig,
        idleFps: rig.idleFps ?? DEFAULT_IDLE_FPS,
        attackFps: rig.attackFps ?? DEFAULT_ATTACK_FPS,
        box: boxOf(rig),
      },
    ];
  })
  .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

export const findMonster = (id: string | null | undefined): MonsterEntry | undefined =>
  id ? monsters.find((m) => m.id === id) : undefined;

/** Sequência de quadros de uma pose; poses sem quadros próprios caem na pose parada. */
export function monsterSequence(entry: MonsterEntry, pose: Pose): { frames: MonsterFrame[]; fps: number; loop: boolean } {
  const { rig } = entry;
  if (pose === 'attack' && rig.attack.length) return { frames: rig.attack, fps: entry.attackFps, loop: false };
  if (pose === 'hurt' && rig.hurt.length) return { frames: rig.hurt.slice(0, 1), fps: 1, loop: false };
  if (pose === 'dead' && rig.dead.length) return { frames: rig.dead.slice(0, 1), fps: 1, loop: false };
  return { frames: rig.idle, fps: entry.idleFps, loop: true }; // parado (também na magia, com aura)
}

/** Duração do ataque, para o telão manter a pose até o último quadro. */
export const monsterAttackMs = (entry: MonsterEntry) => (entry.rig.attack.length / entry.attackFps) * 1000;
