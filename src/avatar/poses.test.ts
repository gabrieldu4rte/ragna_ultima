import { describe, expect, it } from 'vitest';
import { resolveBodyAnimations, resolveHeadFrames } from './poses';
import type { Frame, SheetRow } from './segment';

const f = (x: number, w: number, h: number): Frame => ({ x, y: 0, w, h, top: { x: x + w / 2, y: 0 }, side: { x: x + w, y: h / 2 } });
const row = (...groups: Frame[][]): SheetRow => ({ groups, frames: groups.flat() });
const stand = (x: number, w = 36, h = 72) => f(x, w, h);
const lying = (x: number) => f(x, 70, 46);
const walk = () => Array.from({ length: 8 }, (_, i) => stand(i * 50));
const sway = (x: number) => Array.from({ length: 6 }, (_, i) => stand(x + i * 45, 36 + (i % 2), 72));

describe('resolveBodyAnimations', () => {
  const ready = sway(600);
  const attack = [stand(500), stand(560, 50, 70), stand(630, 70, 60), stand(720, 60, 64)];
  const rows = [
    row([stand(0), stand(50), stand(100), stand(150), stand(200)], [stand(700), stand(750), lying(800)]),
    row(walk()),
    row(walk()),
    row(walk()),
    row(walk(), attack),
    row(walk()),
    row([stand(0, 60, 80), stand(70, 30, 60), stand(120, 80, 50), stand(220, 40, 70), stand(270, 50, 75)], ready),
  ];

  it('usa o balanço da linha 6 como pose de batalha', () => {
    expect(resolveBodyAnimations(rows)!.ready).toBe(ready);
  });

  it('escolhe o ataque nas linhas de ação, ignorando a caminhada', () => {
    expect(resolveBodyAnimations(rows)!.attack).toBe(attack);
  });

  it('encontra dano e KO no grupo que termina deitado', () => {
    const anims = resolveBodyAnimations(rows)!;
    expect(anims.hurt.x).toBe(750);
    expect(anims.dead.x).toBe(800);
  });

  it('usa a pose parada como fallback', () => {
    const anims = resolveBodyAnimations([row([stand(0), stand(50)])])!;
    expect(anims.ready.map((r) => r.x)).toEqual([50]);
    expect(anims.attack.map((r) => r.x)).toEqual([50]);
    expect(anims.dead.x).toBe(50);
  });
});

describe('resolveHeadFrames', () => {
  it('seleciona o penteado pela linha e limita o índice', () => {
    const rows = [row(Array.from({ length: 15 }, (_, i) => stand(i * 40))), row(Array.from({ length: 15 }, (_, i) => stand(i * 40 + 1)))];
    expect(resolveHeadFrames(rows, 1)!.front.x).toBe(41);
    expect(resolveHeadFrames(rows, 99)!.dead.x).toBe(13 * 40 + 1);
  });
});
