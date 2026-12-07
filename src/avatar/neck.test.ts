import { describe, expect, it } from 'vitest';
import { trackNeck } from './neck';
import { segmentSheet, type PixelData } from './segment';

/** Desenha "corpos": tronco cinza com um pescoço vermelho; opcionalmente um braço erguido acima do pescoço. */
function sheet(bodies: Array<{ x: number; neckDx: number; arm?: boolean }>): PixelData {
  const width = 200;
  const height = 60;
  const data = new Uint8ClampedArray(width * height * 4);
  const paint = (x: number, y: number, w: number, h: number, rgb: [number, number, number]) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) data.set([...rgb, 255], (yy * width + xx) * 4);
  };
  for (const b of bodies) {
    paint(b.x, 20, 24, 30, [90, 90, 90]);
    paint(b.x + 8 + b.neckDx, 16, 8, 4, [200, 80, 70]);
    paint(b.x + 9 + b.neckDx, 20, 6, 3, [230, 150, 120]);
    if (b.arm) paint(b.x + 20, 8, 4, 12, [120, 120, 200]);
  }
  return { width, height, data };
}

describe('trackNeck', () => {
  it('segue o pescoço mesmo quando um braço fica acima dele', () => {
    const pixels = sheet([
      { x: 10, neckDx: 0 },
      { x: 60, neckDx: 3 },
      { x: 110, neckDx: 5, arm: true },
    ]);
    const frames = segmentSheet(pixels)[0]!.frames;
    const [ref, a, b] = frames as [typeof frames[0], typeof frames[0], typeof frames[0]];
    const neck = trackNeck(pixels, ref, [a, b]);
    expect(Math.abs(neck.get(a)!.x - a.x - (ref.top.x - ref.x + 3))).toBeLessThanOrEqual(1);
    // O topo do quadro "b" é o braço; o rastreamento deve achar o pescoço, não o braço.
    expect(Math.abs(neck.get(b)!.x - b.x - (ref.top.x - ref.x + 5))).toBeLessThanOrEqual(1);
    expect(neck.get(b)!.y).toBe(16);
  });
});
