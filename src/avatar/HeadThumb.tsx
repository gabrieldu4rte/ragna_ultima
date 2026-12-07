import { memo, useEffect, useRef } from 'react';
import type { Sheet } from './sheet';
import styles from './AvatarCanvas.module.css';

const SIZE = 36;

/** Miniatura de um penteado (quadro frente-esquerda da linha `style`). */
export const HeadThumb = memo(function HeadThumb({ sheet, style }: { sheet: Sheet; style: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    const frame = sheet.rows[style]?.frames[1] ?? sheet.rows[style]?.frames[0];
    if (!ctx || !frame) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.drawImage(sheet.image, frame.x, frame.y, frame.w, frame.h, Math.round((SIZE - frame.w) / 2), Math.round(SIZE - frame.h - 2), frame.w, frame.h);
  }, [sheet, style]);

  return <canvas ref={ref} width={SIZE} height={SIZE} className={styles.thumb} />;
});
