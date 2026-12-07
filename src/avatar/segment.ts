/**
 * Fatiamento automático de folhas "ripadas" (quadros soltos, sem grade fixa):
 * linhas = faixas horizontais com pixels opacos; quadros = colunas contíguas dentro da faixa;
 * grupos = quadros separados por um vão largo (cada grupo costuma ser uma ação diferente).
 */
export interface Point {
  x: number;
  y: number;
}

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Centro do topo do corpo (pescoço) — onde a cabeça é encaixada em pé. */
  top: Point;
  /** Extremidade direita (pescoço quando o corpo está deitado). */
  side: Point;
}

export interface SheetRow {
  frames: Frame[];
  groups: Frame[][];
}

export interface PixelData {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

const GROUP_GAP = 40;
const ANCHOR_DEPTH = 4;

const pixelAt = (data: Uint8ClampedArray, i: number) => (data[i * 4]! << 24) | (data[i * 4 + 1]! << 16) | (data[i * 4 + 2]! << 8) | data[i * 4 + 3]!;

function buildMask({ width, height, data }: PixelData): Uint8Array {
  const mask = new Uint8Array(width * height);
  // Folhas com fundo sólido: se os 4 cantos têm a mesma cor opaca, ela é tratada como transparente.
  const corners = [0, width - 1, (height - 1) * width, height * width - 1].map((i) => pixelAt(data, i));
  const solidBg = data[3]! > 0 && corners.every((c) => c === corners[0]);
  const [br, bg, bb] = [data[0], data[1], data[2]];
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    if (data[o + 3]! === 0) continue;
    if (solidBg && data[o] === br && data[o + 1] === bg && data[o + 2] === bb) continue;
    mask[i] = 1;
  }
  return mask;
}

/** Faixas contíguas de índices `true` em [0, length). */
function runs(length: number, filled: (i: number) => boolean): Array<[number, number]> {
  const result: Array<[number, number]> = [];
  let start = -1;
  for (let i = 0; i <= length; i++) {
    const on = i < length && filled(i);
    if (on && start < 0) start = i;
    else if (!on && start >= 0) {
      result.push([start, i]);
      start = -1;
    }
  }
  return result;
}

export function segmentSheet(pixels: PixelData): SheetRow[] {
  const { width } = pixels;
  const mask = buildMask(pixels);
  const at = (x: number, y: number) => mask[y * width + x] === 1;

  const rowFilled = (y: number) => {
    for (let x = 0; x < width; x++) if (at(x, y)) return true;
    return false;
  };

  return runs(pixels.height, rowFilled).map(([y0, y1]) => {
    const colFilled = (x: number) => {
      for (let y = y0; y < y1; y++) if (at(x, y)) return true;
      return false;
    };

    const frames = runs(width, colFilled).map(([x0, x1]): Frame => {
      const filledRows = runs(y1 - y0, (dy) => {
        for (let x = x0; x < x1; x++) if (at(x, y0 + dy)) return true;
        return false;
      });
      const top = y0 + filledRows[0]![0];
      const bottom = y0 + filledRows[filledRows.length - 1]![1];

      let sumX = 0;
      let countTop = 0;
      for (let y = top; y < Math.min(bottom, top + ANCHOR_DEPTH); y++)
        for (let x = x0; x < x1; x++) if (at(x, y)) (sumX += x), countTop++;

      let sumY = 0;
      let countSide = 0;
      for (let x = x1 - 1; x >= Math.max(x0, x1 - ANCHOR_DEPTH); x--)
        for (let y = top; y < bottom; y++) if (at(x, y)) (sumY += y), countSide++;

      return {
        x: x0,
        y: top,
        w: x1 - x0,
        h: bottom - top,
        top: { x: countTop ? sumX / countTop : (x0 + x1) / 2, y: top },
        side: { x: x1, y: countSide ? sumY / countSide : (top + bottom) / 2 },
      };
    });

    const groups: Frame[][] = [];
    frames.forEach((frame, i) => {
      const prev = frames[i - 1];
      if (!prev || frame.x - (prev.x + prev.w) > GROUP_GAP) groups.push([frame]);
      else groups[groups.length - 1]!.push(frame);
    });

    return { frames, groups };
  });
}
