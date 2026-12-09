import { memo, type CSSProperties } from 'react';
import type { SceneLight, SceneMist } from './backgrounds';
import styles from './SceneEffects.module.css';

interface SceneEffectsProps {
  lights: SceneLight[];
  mists: SceneMist[];
}

/** Ambiente animado sobre o cenário (luzes e névoa), só com CSS e atrás das unidades. */
export const SceneEffects = memo(function SceneEffects({ lights, mists }: SceneEffectsProps) {
  if (!lights.length && !mists.length) return null;
  return (
    <div className={styles.layer} aria-hidden="true">
      {mists.map((m, i) => (
        <span
          key={`mist-${i}`}
          className={styles.mist}
          style={{ top: `${m.y * 100}%`, height: `${m.height * 100}%`, '--color': m.color, '--i': i } as CSSProperties}
        />
      ))}
      {lights.map((l, i) => (
        <span
          key={`light-${i}`}
          className={styles.light}
          data-kind={l.kind}
          style={{ left: `${l.x * 100}%`, top: `${l.y * 100}%`, '--size': l.size, '--color': l.color, '--i': i } as CSSProperties}
        />
      ))}
    </div>
  );
});
