import { useEffect, useState, type ReactNode } from 'react';
import { attackDurationMs, CAST_MS, HURT_MS, POSE_HOLD_MS, type Pose } from '../../avatar/poses';
import { Button } from '../ui/Button';
import styles from './AvatarEditor.module.css';

const POSES: ReadonlyArray<{ pose: Pose; label: string }> = [
  { pose: 'idle', label: 'Parado' },
  { pose: 'attack', label: 'Ataque' },
  { pose: 'cast', label: 'Magia' },
  { pose: 'hurt', label: 'Dano' },
  { pose: 'dead', label: 'KO' },
];

interface PosePreviewProps {
  /** Desenha a figura na pose pedida; `key` muda a cada clique para reiniciar a animação. */
  children: (pose: Pose, key: number) => ReactNode;
  /** Duração do ataque (sem a pausa final); sem ela, usa a duração típica. */
  attackMs?: number;
}

/** Palco de prévia com botões de pose; poses temporárias voltam para "parado" ao terminar. */
export function PosePreview({ children, attackMs }: PosePreviewProps) {
  const [preview, setPreview] = useState<{ pose: Pose; key: number }>({ pose: 'idle', key: 0 });

  useEffect(() => {
    const ms =
      preview.pose === 'attack' ? (attackMs !== undefined ? attackMs + POSE_HOLD_MS : attackDurationMs(4))
      : preview.pose === 'cast' ? CAST_MS
      : preview.pose === 'hurt' ? HURT_MS
      : 0;
    if (!ms) return;
    const timer = setTimeout(() => setPreview((p) => ({ pose: 'idle', key: p.key })), ms);
    return () => clearTimeout(timer);
  }, [preview, attackMs]);

  return (
    <div className={styles.preview}>
      <div className={styles.stage} data-pose={preview.pose}>
        {children(preview.pose, preview.key)}
      </div>
      <div className={styles.poses} role="group" aria-label="Pré-visualizar pose">
        {POSES.map(({ pose, label }) => (
          <Button key={pose} size="sm" active={preview.pose === pose} onClick={() => setPreview((p) => ({ pose, key: p.key + 1 }))}>
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
