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
/** Leve diagonal: cada unidade mais à frente se afasta um pouco do centro. */
const DIAGONAL_STEP = 0.012;
const DEPTH_MIN = 0.86;

const lanesFor = (count: number) => (count <= 2 ? 1 : count <= 5 ? 2 : 3);

/**
 * Distribui as unidades de um lado pela faixa de chão: do fundo para a frente, em zigue-zague
 * de 1 a 3 pistas, para que ninguém fique escondido atrás de outro nem saia da cena.
 */
export function formation(count: number, side: Side, floor: Floor): Slot[] {
  const lanes = lanesFor(count);
  const outward = side === 'hero' ? 1 : -1;
  const center = SIDE_X[side] - (outward * (lanes - 1) * LANE_STEP) / 2;
  const span = floor.bottom - floor.top;
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return {
      x: center + outward * ((i % lanes) * LANE_STEP + i * DIAGONAL_STEP),
      y: floor.top + t * span,
      depth: DEPTH_MIN + (1 - DEPTH_MIN) * t,
    };
  });
}
