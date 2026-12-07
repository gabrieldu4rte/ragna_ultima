import type { PixelData, SheetRow } from './segment';

/**
 * Alinhamento entre penteados. Nas folhas de cabeça só o cabelo muda de linha para linha — o rosto é
 * idêntico. Cabelos longos aumentam a caixa do quadro para baixo, então "base da caixa" não é o queixo.
 * Aqui cada penteado é comparado ao penteado 0 (pixels exatamente iguais = rosto) para achar o
 * deslocamento que coloca o rosto no mesmo lugar.
 */
export interface Offset {
  dx: number;
  dy: number;
}

const RANGE_X = 8;
const RANGE_Y_UP = 12;
const RANGE_Y_DOWN = 6;

export function alignHeadFrame(pixels: PixelData, rows: SheetRow[], style: number, col: number): Offset {
  const base = rows[0]?.frames[col];
  const target = rows[style]?.frames[col];
  if (!base || !target || style === 0) return { dx: 0, dy: 0 };
  const { width, data } = pixels;
  const key = (o: number) => (data[o]! << 24) | (data[o + 1]! << 16) | (data[o + 2]! << 8) | data[o + 3]!;

  // Pixels do penteado 0, relativos ao centro da base do quadro.
  const reference = new Map<number, number>();
  const pack = (x: number, y: number) => (x + 512) * 1024 + (y + 512);
  for (let y = base.y; y < base.y + base.h; y++) {
    for (let x = base.x; x < base.x + base.w; x++) {
      const o = (y * width + x) * 4;
      if (data[o + 3]) reference.set(pack(x - Math.round(base.x + base.w / 2), y - (base.y + base.h)), key(o));
    }
  }

  const tcx = Math.round(target.x + target.w / 2);
  const tby = target.y + target.h;
  let best = { score: -1, dx: 0, dy: 0 };
  for (let dy = -RANGE_Y_UP; dy <= RANGE_Y_DOWN; dy++) {
    for (let dx = -RANGE_X; dx <= RANGE_X; dx++) {
      let score = 0;
      for (let y = target.y; y < tby; y++) {
        for (let x = target.x; x < target.x + target.w; x++) {
          const o = (y * width + x) * 4;
          if (data[o + 3] && reference.get(pack(x - tcx - dx, y - tby - dy)) === key(o)) score++;
        }
      }
      if (score > best.score) best = { score, dx, dy };
    }
  }
  return { dx: best.dx, dy: best.dy };
}
