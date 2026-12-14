import type { Side } from '../domain/types';
import type { Floor } from './backgrounds';

/** Posição dos pés de uma unidade na cena, em frações (x da largura, y da altura). */
export interface Slot {
  x: number;
  y: number;
  /** Escala de profundidade: unidades ao fundo ficam um pouco menores. */
  depth: number;
}

/** Centro horizontal de cada lado: inimigos à esquerda, heróis à direita (estilo FF). */
const SIDE_X: Record<Side, number> = { enemy: 0.3, hero: 0.7 };
/** Distância entre as "pistas" da formação em zigue-zague. */
const LANE_STEP = 0.1;
/** Com PV/PM visível, as caixas sob os pés pedem pistas mais afastadas para não se encostarem. */
const WIDE_LANE_STEP = 0.14;
/** Leve diagonal: cada unidade mais à frente se afasta um pouco do centro. */
const DIAGONAL_STEP = 0.012;
const DEPTH_MIN = 0.86;

const lanesFor = (count: number) => (count <= 2 ? 1 : count <= 5 ? 2 : 3);

/**
 * Distribui as unidades de um lado pela faixa de chão: do fundo para a frente, em zigue-zague
 * de 1 a 3 pistas, para que ninguém fique escondido atrás de outro nem saia da cena.
 */
export function formation(count: number, side: Side, floor: Floor, roomy = false): Slot[] {
  const lanes = lanesFor(count);
  const step = roomy ? WIDE_LANE_STEP : LANE_STEP;
  const outward = side === 'hero' ? 1 : -1;
  const center = SIDE_X[side] - (outward * (lanes - 1) * step) / 2;
  const span = floor.bottom - floor.top;
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return {
      x: center + outward * ((i % lanes) * step + i * DIAGONAL_STEP),
      y: floor.top + t * span,
      depth: DEPTH_MIN + (1 - DEPTH_MIN) * t,
    };
  });
}

/** NPCs ficam no centro, ao fundo do chão, lado a lado (entre os dois grupos). */
export function npcFormation(count: number, floor: Floor): Slot[] {
  const step = 0.08;
  return Array.from({ length: count }, (_, i) => ({
    x: 0.5 + (i - (count - 1) / 2) * step,
    y: floor.top + (floor.bottom - floor.top) * 0.15,
    depth: DEPTH_MIN + (1 - DEPTH_MIN) * 0.15,
  }));
}

/**
 * Faixa de chão útil: se a janela de status cobre a base da cena (telas largas), os pés e os rótulos
 * sob eles precisam terminar acima dela. A faixa encolhe (e, se preciso, sobe) sem sair do cenário.
 */
export function usableFloor(floor: Floor, coveredBottom: number, labelSpace: number): Floor {
  const bottom = Math.min(floor.bottom, 1 - coveredBottom - labelSpace);
  const top = Math.max(MIN_FLOOR_TOP, Math.min(floor.top, bottom - MIN_FLOOR_SPAN));
  return { top, bottom: Math.max(bottom, top) };
}

/** Altura mínima da faixa de chão e quão alto ela pode subir na imagem. */
const MIN_FLOOR_SPAN = 0.12;
const MIN_FLOOR_TOP = 0.3;
