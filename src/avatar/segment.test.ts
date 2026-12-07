import { describe, expect, it } from 'vitest';
import { segmentSheet, type PixelData } from './segment';

/** Cria uma imagem RGBA transparente com retângulos opacos. */
function image(width: number, height: number, rects: Array<[number, number, number, number]>): PixelData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [x, y, w, h] of rects)
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) data[(yy * width + xx) * 4 + 3] = 255;
  return { width, height, data };
}

describe('segmentSheet', () => {
  it('separa linhas, quadros e grupos', () => {
    const rows = segmentSheet(
      image(300, 100, [
        [0, 0, 10, 20],
        [15, 2, 10, 18],
        [100, 0, 10, 20], // vão > 40 → novo grupo
        [0, 50, 20, 10],
      ]),
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]!.frames.map((f) => [f.x, f.y, f.w, f.h])).toEqual([
      [0, 0, 10, 20],
      [15, 2, 10, 18],
      [100, 0, 10, 20],
    ]);
    expect(rows[0]!.groups.map((g) => g.length)).toEqual([2, 1]);
    expect(rows[1]!.frames[0]).toMatchObject({ x: 0, y: 50, w: 20, h: 10 });
  });

  it('calcula âncoras de pescoço (topo) e lateral', () => {
    const [row] = segmentSheet(image(50, 50, [[10, 10, 4, 4], [8, 14, 8, 20]]));
    const frame = row!.frames[0]!;
    expect(frame.top).toEqual({ x: 11.5, y: 10 });
    expect(frame.side.x).toBe(16);
  });

  it('ignora fundo sólido usando a cor do canto', () => {
    const px = image(20, 20, [[5, 5, 4, 4]]);
    for (let i = 0; i < 400; i++) if (px.data[i * 4 + 3] === 0) px.data.set([255, 0, 255, 255], i * 4);
    for (let y = 5; y < 9; y++) for (let x = 5; x < 9; x++) px.data.set([10, 10, 10, 255], (y * 20 + x) * 4);
    const rows = segmentSheet(px);
    expect(rows[0]!.frames[0]).toMatchObject({ x: 5, y: 5, w: 4, h: 4 });
  });
});
