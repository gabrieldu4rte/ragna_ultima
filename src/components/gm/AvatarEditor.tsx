import { useEffect, useState } from 'react';
import type { AvatarConfig } from '../../domain/types';
import { bodies, findHeadUrl, headFamilies } from '../../avatar/catalog';
import { AvatarCanvas } from '../../avatar/AvatarCanvas';
import { HeadThumb } from '../../avatar/HeadThumb';
import { useHeadSheet } from '../../avatar/sheet';
import { attackDurationMs, CAST_MS, HURT_MS, type Pose } from '../../avatar/poses';
import { Button } from '../ui/Button';
import styles from './AvatarEditor.module.css';

interface AvatarEditorProps {
  value: AvatarConfig;
  onChange: (avatar: AvatarConfig) => void;
}

const PREVIEW_POSES: ReadonlyArray<{ pose: Pose; label: string; ms?: number }> = [
  { pose: 'idle', label: 'Parado' },
  { pose: 'attack', label: 'Ataque', ms: attackDurationMs(4) },
  { pose: 'cast', label: 'Magia', ms: CAST_MS },
  { pose: 'hurt', label: 'Dano', ms: HURT_MS },
  { pose: 'dead', label: 'KO' },
];

/** Monta o personagem: classe (corpo) + família de cabeças + cor + penteado, com prévia animada. */
export function AvatarEditor({ value, onChange }: AvatarEditorProps) {
  const update = (patch: Partial<AvatarConfig>) => onChange({ ...value, ...patch });
  const family = headFamilies.find((f) => f.id === value.headFamily) ?? headFamilies[0];
  const headSheet = useHeadSheet(findHeadUrl(value.headFamily, value.hairColor));
  const styleCount = headSheet?.rows.length ?? 0;

  const [preview, setPreview] = useState<{ pose: Pose; key: number }>({ pose: 'idle', key: 0 });
  useEffect(() => {
    const ms = PREVIEW_POSES.find((p) => p.pose === preview.pose)?.ms;
    if (!ms) return;
    const timer = setTimeout(() => setPreview((p) => ({ pose: 'idle', key: p.key })), ms);
    return () => clearTimeout(timer);
  }, [preview]);

  const changeFamily = (id: string) => {
    const next = headFamilies.find((f) => f.id === id);
    if (!next) return;
    const color = next.colors.find((c) => c.name === value.hairColor) ?? next.colors[0]!;
    onChange({ ...value, headFamily: next.id, hairColor: color.name, hairStyle: 0 });
  };

  return (
    <fieldset className={styles.editor}>
      <legend>Personagem</legend>

      <div className={styles.layout}>
        <div className={styles.preview}>
          <div className={styles.stage}>
            <AvatarCanvas key={preview.key} avatar={value} pose={preview.pose} scale={2} />
          </div>
          <div className={styles.poses} role="group" aria-label="Pré-visualizar pose">
            {PREVIEW_POSES.map(({ pose, label }) => (
              <Button key={pose} size="sm" active={preview.pose === pose} onClick={() => setPreview((p) => ({ pose, key: p.key + 1 }))}>
                {label}
              </Button>
            ))}
          </div>
          <div className={styles.offsets}>
            <label>
              Cabeça X
              <input type="number" value={value.headOffsetX} onChange={(e) => update({ headOffsetX: Math.round(Number(e.target.value) || 0) })} />
            </label>
            <label>
              Cabeça Y
              <input type="number" value={value.headOffsetY} onChange={(e) => update({ headOffsetY: Math.round(Number(e.target.value) || 0) })} />
            </label>
            <label>
              Escala
              <input type="number" min={0.5} max={4} step={0.25} value={value.scale} onChange={(e) => update({ scale: Math.min(4, Math.max(0.5, Number(e.target.value) || 1)) })} />
            </label>
          </div>
        </div>

        <div className={styles.pickers}>
          <section>
            <h3>Classe</h3>
            <ul className={styles.classGrid}>
              {bodies.map((body) => (
                <li key={body.id}>
                  <button type="button" className={styles.option} data-selected={body.id === value.bodyId || undefined} onClick={() => update({ bodyId: body.id })} title={body.name}>
                    <AvatarCanvas avatar={{ ...value, bodyId: body.id }} scale={0.6} />
                    <span>{body.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <div className={styles.hairHeader}>
              <h3>Cabelo</h3>
              {headFamilies.length > 1 && (
                <select value={family?.id} onChange={(e) => changeFamily(e.target.value)} aria-label="Conjunto de cabeças">
                  {headFamilies.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div className={styles.colors} role="radiogroup" aria-label="Cor do cabelo">
              {family?.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  role="radio"
                  aria-checked={c.name === value.hairColor}
                  className={styles.swatch}
                  style={{ background: c.swatch }}
                  title={c.label}
                  onClick={() => update({ hairColor: c.name })}
                />
              ))}
            </div>
            <ul className={styles.hairGrid}>
              {headSheet &&
                Array.from({ length: styleCount }, (_, style) => (
                  <li key={style}>
                    <button
                      type="button"
                      className={styles.option}
                      data-selected={style === value.hairStyle || undefined}
                      onClick={() => update({ hairStyle: style })}
                      title={`Penteado ${style + 1}`}
                    >
                      <HeadThumb sheet={headSheet} style={style} />
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        </div>
      </div>
    </fieldset>
  );
}
