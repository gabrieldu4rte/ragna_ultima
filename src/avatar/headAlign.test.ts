import { describe, expect, it } from 'vitest';
import { alignHeadFrame } from './headAlign';
import { segmentSheet, type PixelData } from './segment';

describe('alignHeadFrame', () => {
  it('encontra o rosto mesmo com cabelo longo aumentando o quadro', () => {
    const width = 60;
    const height = 60;
    const data = new Uint8ClampedArray(width * height * 4);
    const px = (x: number, y: number, rgb: [number, number, number]) => data.set([...rgb, 255], (y * width + x) * 4);
    // Penteado 0: rosto 6x6 com um "olho" distinto
    const face = (ox: number, oy: number) => {
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) px(ox + x, oy + y, [250, 200, 170]);
      px(ox + 2, oy + 2, [20, 20, 20]);
    };
    face(10, 5);
    // Penteado 1: mesmo rosto + cabelo pendendo 5px abaixo
    face(10, 30);
    for (let y = 36; y < 41; y++) px(15, y, [200, 50, 50]);
    const pixels: PixelData = { width, height, data };
    const rows = segmentSheet(pixels);
    rows.forEach((r) => (r.frames = [r.frames[0]!, r.frames[0]!]));
    expect(alignHeadFrame(pixels, rows, 1, 1)).toEqual({ dx: 0, dy: -5 });
  });
});
