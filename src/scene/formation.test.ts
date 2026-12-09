import { describe, expect, it } from 'vitest';
import { formation } from './formation';

const floor = { top: 0.5, bottom: 0.8 };

describe('formação', () => {
  it('uma unidade fica no meio do chão do seu lado', () => {
    const [hero] = formation(1, 'hero', floor);
    const [enemy] = formation(1, 'enemy', floor);
    expect(hero!.y).toBeCloseTo(0.65);
    expect(hero!.x).toBeGreaterThan(0.5);
    expect(enemy!.x).toBeLessThan(0.5);
  });

  it('todas as unidades ficam dentro da faixa de chão e da cena', () => {
    for (const side of ['hero', 'enemy'] as const) {
      for (let n = 1; n <= 8; n++) {
        for (const s of formation(n, side, floor)) {
          expect(s.y).toBeGreaterThanOrEqual(floor.top);
          expect(s.y).toBeLessThanOrEqual(floor.bottom);
          expect(s.x).toBeGreaterThan(0.08);
          expect(s.x).toBeLessThan(0.92);
        }
      }
    }
  });

  it('vai do fundo para a frente e as do fundo ficam menores', () => {
    const slots = formation(4, 'enemy', floor);
    expect(slots.map((s) => s.y)).toEqual([...slots.map((s) => s.y)].sort((a, b) => a - b));
    expect(slots[0]!.depth).toBeLessThan(slots[3]!.depth);
  });
});
