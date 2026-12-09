import type { AvatarConfig } from '../../domain/types';
import { bodies, findHeadUrl, headFamilies } from '../../avatar/catalog';
import { AvatarCanvas } from '../../avatar/AvatarCanvas';
import { HeadThumb } from '../../avatar/HeadThumb';
import { useHeadSheet } from '../../avatar/sheet';
import { PosePreview } from './PosePreview';
import styles from './AvatarEditor.module.css';

interface AvatarEditorProps {
  value: AvatarConfig;
  onChange: (avatar: AvatarConfig) => void;
}

/** Monta o personagem: classe (corpo) + família de cabeças + cor + penteado, com prévia animada. */
export function AvatarEditor({ value, onChange }: AvatarEditorProps) {
  const update = (patch: Partial<AvatarConfig>) => onChange({ ...value, ...patch });
  const family = headFamilies.find((f) => f.id === value.headFamily) ?? headFamilies[0];
  const headSheet = useHeadSheet(findHeadUrl(value.headFamily, value.hairColor));
  const styleCount = headSheet?.rows.length ?? 0;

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
        <PosePreview>{(pose, key) => <AvatarCanvas key={key} avatar={value} pose={pose} scale={2} />}</PosePreview>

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
