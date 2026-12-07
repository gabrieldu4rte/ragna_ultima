import type { Frame, PixelData, Point } from './segment';

/**
 * Rastreamento do pescoço quadro a quadro.
 * As folhas de corpo não trazem pontos de encaixe (no jogo eles vêm de arquivos .act),
 * então a região pescoço/gola do quadro de referência é usada como molde e procurada
 * em cada quadro seguinte, numa janela próxima à posição anterior — o movimento entre
 * quadros de uma animação é pequeno, o que evita confundir o pescoço com braços ou armas.
 */
interface PatchPixel {
  dx: number;
  dy: number;
  r: number;
  g: number;
  b: number;
}

const PATCH_HALF_WIDTH = 10;
const PATCH_HEIGHT = 12;
const SEARCH_RADIUS = 9;
const MISS_COST = 300;
const MOTION_COST = 2;

function readPatch({ width, data }: PixelData, frame: Frame, anchor: Point): PatchPixel[] {
  const patch: PatchPixel[] = [];
  const ax = Math.round(anchor.x);
  const ay = Math.round(anchor.y);
  for (let y = ay; y < Math.min(ay + PATCH_HEIGHT, frame.y + frame.h); y++) {
    for (let x = Math.max(frame.x, ax - PATCH_HALF_WIDTH); x < Math.min(frame.x + frame.w, ax + PATCH_HALF_WIDTH); x++) {
      const o = (y * width + x) * 4;
      if (data[o + 3]) patch.push({ dx: x - ax, dy: y - ay, r: data[o]!, g: data[o + 1]!, b: data[o + 2]! });
    }
  }
  return patch;
}

/** Custo de casar o molde com o quadro centrado em (cx, cy); interrompe ao passar de `limit`. */
function cost({ width, data }: PixelData, frame: Frame, patch: PatchPixel[], cx: number, cy: number, limit: number): number {
  let total = 0;
  for (const p of patch) {
    const x = cx + p.dx;
    const y = cy + p.dy;
    if (x < frame.x || x >= frame.x + frame.w || y < frame.y || y >= frame.y + frame.h) total += MISS_COST;
    else {
      const o = (y * width + x) * 4;
      total += data[o + 3] ? Math.abs(data[o]! - p.r) + Math.abs(data[o + 1]! - p.g) + Math.abs(data[o + 2]! - p.b) : MISS_COST;
    }
    if (total >= limit) return total;
  }
  return total;
}

/** Posição relativa ao centro da base do quadro (é assim que os quadros são alinhados no desenho). */
const toFeet = (f: Frame, p: Point): Point => ({ x: p.x - (f.x + f.w / 2), y: p.y - (f.y + f.h) });
const fromFeet = (f: Frame, p: Point): Point => ({ x: p.x + (f.x + f.w / 2), y: p.y + (f.y + f.h) });

/**
 * Retorna o ponto do pescoço de cada quadro de `frames`, partindo do pescoço `start` conhecido
 * no quadro `reference`. O molde é atualizado a cada quadro.
 */
export function trackNeck(pixels: PixelData, reference: Frame, frames: Frame[], start: Point = reference.top): Map<Frame, Point> {
  const result = new Map<Frame, Point>([[reference, start]]);
  let patch = readPatch(pixels, reference, start);
  let predicted = toFeet(reference, start);

  for (const frame of frames) {
    if (result.has(frame)) continue;
    const guess = fromFeet(frame, predicted);
    let best = { cost: Infinity, x: Math.round(guess.x), y: Math.round(guess.y) };
    for (let dy = -SEARCH_RADIUS; dy <= SEARCH_RADIUS; dy++) {
      for (let dx = -SEARCH_RADIUS; dx <= SEARCH_RADIUS; dx++) {
        const cx = Math.round(guess.x) + dx;
        const cy = Math.round(guess.y) + dy;
        const motion = (dx * dx + dy * dy) * MOTION_COST;
        const c = cost(pixels, frame, patch, cx, cy, best.cost - motion) + motion;
        if (c < best.cost) best = { cost: c, x: cx, y: cy };
      }
    }
    const neck = { x: best.x, y: best.y };
    result.set(frame, neck);
    predicted = toFeet(frame, neck);
    patch = readPatch(pixels, frame, neck);
  }
  return result;
}

/** Histograma de cores grosseiro (64 caixas), usado para distinguir quadros de frente e de costas. */
export function colorHistogram({ width, data }: PixelData, f: Frame): Float32Array {
  const hist = new Float32Array(64);
  let count = 0;
  for (let y = f.y; y < f.y + f.h; y++) {
    for (let x = f.x; x < f.x + f.w; x++) {
      const o = (y * width + x) * 4;
      if (!data[o + 3]) continue;
      hist[((data[o]! >> 6) << 4) | ((data[o + 1]! >> 6) << 2) | (data[o + 2]! >> 6)]! += 1;
      count++;
    }
  }
  if (count) for (let i = 0; i < 64; i++) hist[i]! /= count;
  return hist;
}

export const histogramSimilarity = (a: Float32Array, b: Float32Array): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += Math.min(a[i]!, b[i]!);
  return s;
};

/** Tons de pele do "toco" do pescoço (e das mãos) nas folhas de RO. */
const isSkin = (r: number, g: number, b: number) => r >= 150 && r - g >= 25 && r - g <= 95 && g - b >= 0 && g - b <= 70;

interface SkinCluster {
  count: number;
  cx: number;
  cy: number;
  top: number;
  /** Média de x nas 2 linhas mais altas do grupo (a borda do pescoço). */
  topX: number;
}

const TOP_EDGE_ROWS = 2;

function skinClusters({ width, data }: PixelData, f: Frame): SkinCluster[] {
  const seen = new Uint8Array(f.w * f.h);
  const skinAt = (x: number, y: number) => {
    const o = (y * width + x) * 4;
    return data[o + 3]! > 0 && isSkin(data[o]!, data[o + 1]!, data[o + 2]!);
  };
  const clusters: SkinCluster[] = [];
  for (let y = f.y; y < f.y + f.h; y++) {
    for (let x = f.x; x < f.x + f.w; x++) {
      const i = (y - f.y) * f.w + (x - f.x);
      if (seen[i] || !skinAt(x, y)) continue;
      seen[i] = 1;
      const stack = [x, y];
      const c = { count: 0, sx: 0, sy: 0, top: y };
      const points: number[] = [];
      while (stack.length) {
        const py = stack.pop()!;
        const px = stack.pop()!;
        points.push(px, py);
        c.count++;
        c.sx += px;
        c.sy += py;
        c.top = Math.min(c.top, py);
        for (const [nx, ny] of [[px + 1, py], [px - 1, py], [px, py + 1], [px, py - 1]] as const) {
          if (nx < f.x || nx >= f.x + f.w || ny < f.y || ny >= f.y + f.h) continue;
          const j = (ny - f.y) * f.w + (nx - f.x);
          if (!seen[j] && skinAt(nx, ny)) {
            seen[j] = 1;
            stack.push(nx, ny);
          }
        }
      }
      if (c.count < 4) continue;
      let edgeX = 0;
      let edgeCount = 0;
      for (let k = 0; k < points.length; k += 2) {
        if (points[k + 1]! < c.top + TOP_EDGE_ROWS) (edgeX += points[k]!), edgeCount++;
      }
      clusters.push({ count: c.count, cx: c.sx / c.count, cy: c.sy / c.count, top: c.top, topX: edgeX / edgeCount });
    }
  }
  return clusters;
}

/**
 * Localiza o "toco" do pescoço pela cor de pele.
 * De pé: o grupo de pele mais alto na faixa central (mãos costumam ficar nas laterais).
 * Deitado (KO, cabeça para a direita): o grupo mais próximo do canto superior direito.
 */
export function findNeckBySkin(pixels: PixelData, f: Frame, pose: 'upright' | 'lying'): Point | null {
  const clusters = skinClusters(pixels, f);
  if (pose === 'lying') {
    const best = clusters.sort((a, b) => f.x + f.w - a.cx + (a.cy - f.y) - (f.x + f.w - b.cx + (b.cy - f.y)))[0];
    return best ? { x: Math.round(best.cx), y: Math.round(best.cy) } : null;
  }
  const best = clusters
    .filter((c) => c.cx >= f.x + f.w * 0.2 && c.cx <= f.x + f.w * 0.85 && c.top < f.y + f.h * 0.35)
    .sort((a, b) => a.top - b.top)[0];
  // A borda superior do grupo é o toco do pescoço; abaixo dele a pele pode se fundir com golas claras.
  return best ? { x: Math.round(best.topX), y: best.top } : null;
}
