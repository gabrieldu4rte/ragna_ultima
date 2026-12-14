import { memo, useState, type CSSProperties } from 'react';
import type { NpcEntry } from './catalog';
import styles from './Npc.module.css';

/** Mesma escala dos personagens. */
const NPC_SCALE = 1.25;

/** Sprite parado do NPC na cena, com o pixel art nítido e na escala da cena. */
export const NpcFigure = memo(function NpcFigure({ npc }: { npc: NpcEntry }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const style = size ? ({ '--w': size.w, '--h': size.h, '--scale': NPC_SCALE } as CSSProperties) : undefined;
  return (
    <img
      className={styles.figure}
      src={npc.spriteUrl}
      alt={npc.label}
      style={style}
      data-loading={!size || undefined}
      draggable={false}
      onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
    />
  );
});
