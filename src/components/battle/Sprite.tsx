import { memo, type CSSProperties } from 'react';
import type { SpriteConfig } from '../../domain/types';
import { useImageUrl } from '../../hooks/useImageUrl';
import styles from './Sprite.module.css';

interface SpriteProps {
  sprite: SpriteConfig;
  /** Espelhamento extra aplicado pelo lado do campo. */
  mirror?: boolean;
  paused?: boolean;
}

/**
 * Anima uma faixa horizontal de quadros usando apenas CSS (`steps()`),
 * sem re-render do React por quadro.
 */
export const Sprite = memo(function Sprite({ sprite, mirror = false, paused = false }: SpriteProps) {
  const url = useImageUrl(sprite.src);
  if (!url) return null;

  const frames = Math.max(1, Math.floor(sprite.frameCount));
  const duration = frames / Math.max(0.1, sprite.fps);
  const flip = sprite.flip !== mirror;

  const style = {
    '--sprite-url': `url("${url}")`,
    '--fw': sprite.frameWidth,
    '--fh': sprite.frameHeight,
    '--ox': sprite.offsetX,
    '--oy': sprite.offsetY,
    '--frames': frames,
    '--duration': `${duration}s`,
    '--scale': sprite.scale,
    '--flip': flip ? -1 : 1,
  } as CSSProperties;

  return (
    <div className={styles.box} style={style}>
      <div
        className={styles.sprite}
        data-animated={frames > 1 || undefined}
        data-paused={paused || undefined}
        role="img"
      />
    </div>
  );
});
