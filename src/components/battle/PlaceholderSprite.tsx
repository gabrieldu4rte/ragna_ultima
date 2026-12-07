import { memo } from 'react';
import type { Side } from '../../domain/types';
import styles from './PlaceholderSprite.module.css';

interface PlaceholderSpriteProps {
  name: string;
  color: string;
  side: Side;
}

/** Marcador genérico usado enquanto a ficha não tem sprite: escudo (herói) ou cristal (inimigo). */
export const PlaceholderSprite = memo(function PlaceholderSprite({ name, color, side }: PlaceholderSpriteProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <svg className={styles.token} viewBox="0 0 64 72" aria-hidden="true">
      <ellipse cx="32" cy="68" rx="20" ry="4" fill="rgba(0,0,0,.35)" />
      {side === 'hero' ? (
        <path d="M32 4 L56 12 L54 40 Q50 56 32 64 Q14 56 10 40 L8 12 Z" fill={color} stroke="#1b1b2f" strokeWidth="3" />
      ) : (
        <path d="M32 4 L54 26 L46 58 L18 58 L10 26 Z" fill={color} stroke="#1b1b2f" strokeWidth="3" />
      )}
      <path d="M20 16 L30 12 L26 30 Z" fill="rgba(255,255,255,.45)" />
      <text x="32" y="44" textAnchor="middle" className={styles.initial}>
        {initial}
      </text>
    </svg>
  );
});
