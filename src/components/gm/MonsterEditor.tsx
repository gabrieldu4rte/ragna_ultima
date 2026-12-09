import { findMonster, monsterAttackMs, monsters } from '../../monster/catalog';
import { MonsterCanvas } from '../../monster/MonsterCanvas';
import { PosePreview } from './PosePreview';
import styles from './AvatarEditor.module.css';

interface MonsterEditorProps {
  value: string | null;
  /** Recebe o id e o nome em português do monstro escolhido. */
  onChange: (monsterId: string, label: string) => void;
}

/** Escolha do monstro (folhas fixas de /sprite-bank/monsters), com prévia das poses. */
export function MonsterEditor({ value, onChange }: MonsterEditorProps) {
  const selected = findMonster(value);

  return (
    <fieldset className={styles.editor}>
      <legend>Monstro</legend>

      <div className={styles.layout}>
        {selected ? (
          <PosePreview attackMs={monsterAttackMs(selected)}>
            {(pose, key) => <MonsterCanvas key={key} monsterId={selected.id} pose={pose} scale={2} />}
          </PosePreview>
        ) : (
          <p className={styles.empty}>Escolha um monstro ao lado.</p>
        )}

        <div className={styles.pickers}>
          <section>
            <h3>Monstros</h3>
            <ul className={styles.classGrid}>
              {monsters.map((m) => (
                <li key={m.id}>
                  <button type="button" className={styles.option} data-selected={m.id === value || undefined} onClick={() => onChange(m.id, m.label)} title={m.label}>
                    <MonsterCanvas monsterId={m.id} scale={0.6} still />
                    <span>{m.label}</span>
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
