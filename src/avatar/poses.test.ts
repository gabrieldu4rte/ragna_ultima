import { describe, expect, it } from 'vitest';
import { resolveBodyAnimations, resolveHeadFrames } from './poses';
import type { Frame, SheetRow } from './segment';

const f = (x: number, w: number, h: number): Frame => ({ x, y: 0, w, h, top: { x: x + w / 2, y: 0 }, side: { x: x + w, y: h / 2 } });
const row = (...groups: Frame[][]): SheetRow => ({ groups, frames: groups.flat() });
const stand = (x: number) => f(x, 36, 72);
const lying = (x: number) => f(x, 70, 46);

describe('resolveBodyAnimations', () => {
  it('encontra parado, dano, KO e ataque no layout comum', () => {
    const attack = [stand(600), stand(650), stand(700), stand(750)];
    const anims = resolveBodyAnimations([
      row([stand(0), stand(50), stand(100)], [stand(700), stand(750), lying(800)]),
      row([stand(0)]),
      row([stand(0)], attack),
    ])!;
    expect(anims.idle.x).toBe(50);
    expect(anims.hurt.x).toBe(750);
    expect(anims.dead.x).toBe(800);
    expect(anims.attack).toBe(attack);
  });

  it('pula grupos de dano/KO ao procurar o ataque (ex.: Ferreiro)', () => {
    const attack = [stand(600), stand(650), stand(700), stand(750)];
    const anims = resolveBodyAnimations([
      row([stand(0), stand(50)], [stand(600), stand(650), stand(700), stand(750)]),
      row([stand(0)], [stand(700), stand(750), lying(800)]),
      row([stand(0)], [stand(700), stand(750), lying(800)]),
      row([stand(0)], attack),
    ])!;
    expect(anims.dead.x).toBe(800);
    expect(anims.attack).toBe(attack);
  });

  it('usa a pose parada como fallback', () => {
    const anims = resolveBodyAnimations([row([stand(0), stand(50)])])!;
    expect(anims.attack).toEqual([anims.idle]);
    expect(anims.dead).toBe(anims.idle);
  });
});

describe('resolveHeadFrames', () => {
  it('seleciona o penteado pela linha e limita o índice', () => {
    const rows = [row(Array.from({ length: 15 }, (_, i) => stand(i * 40))), row(Array.from({ length: 15 }, (_, i) => stand(i * 40 + 1)))];
    expect(resolveHeadFrames(rows, 1)!.front.x).toBe(41);
    expect(resolveHeadFrames(rows, 99)!.dead.x).toBe(13 * 40 + 1);
  });
});
