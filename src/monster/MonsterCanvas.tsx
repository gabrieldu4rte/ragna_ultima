import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { onTick } from '../lib/ticker';
import type { Pose } from '../avatar/poses';
import { findMonster, monsterSequence, type MonsterFrame } from './catalog';
import styles from '../avatar/AvatarCanvas.module.css';

/** Mesma escala padrão dos personagens, para monstros e heróis ficarem proporcionais. */
export const MONSTER_SCALE = 1.25;

const images = new Map<string, Promise<HTMLImageElement>>();
const loadImage = (url: string) => {
  let pending = images.get(url);
  if (!pending) {
    const image = new Image();
    image.src = url;
    pending = image.decode().then(() => image);
    images.set(url, pending);
  }
  return pending;
};

function useImage(url: string | undefined) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    setImage(null);
    if (!url) return;
    let alive = true;
    loadImage(url).then((img) => alive && setImage(img), () => undefined);
    return () => {
      alive = false;
    };
  }, [url]);
  return image;
}

interface MonsterCanvasProps {
  monsterId: string;
  pose?: Pose;
  mirror?: boolean;
  scale?: number;
  /** Congela no primeiro quadro (miniaturas). */
  still?: boolean;
}

/** Desenha um monstro da pasta sprite-bank/monsters com o ponto de apoio de cada quadro fixo. */
export const MonsterCanvas = memo(function MonsterCanvas({ monsterId, pose = 'idle', mirror = false, scale = MONSTER_SCALE, still = false }: MonsterCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const entry = findMonster(monsterId);
  const image = useImage(entry?.url);
  const width = entry ? entry.box.halfWidth * 2 : 1;
  const height = entry ? entry.box.top + entry.box.bottom : 1;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || !entry || !image) return;
    const { halfWidth, top } = entry.box;
    const draw = (f: MonsterFrame) => {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, f.x, f.y, f.w, f.h, halfWidth - (f.ax - f.x), top - (f.ay - f.y), f.w, f.h);
    };

    const sequence = monsterSequence(entry, pose);
    if (still || sequence.frames.length === 1) {
      draw(sequence.frames[0]!);
      return;
    }
    const start = performance.now();
    let current = -1;
    return onTick((now) => {
      const step = Math.floor(((now - start) / 1000) * sequence.fps);
      const index = sequence.loop ? step % sequence.frames.length : Math.min(step, sequence.frames.length - 1);
      if (index !== current) draw(sequence.frames[(current = index)]!);
    });
  }, [entry, image, pose, still, width, height]);

  const style = { '--avatar-scale': scale, '--avatar-w': width, '--avatar-h': height } as CSSProperties;

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={styles.canvas}
      data-mirror={mirror || undefined}
      data-loading={!image || undefined}
      style={style}
      role="img"
      aria-label={entry?.label}
    />
  );
});
