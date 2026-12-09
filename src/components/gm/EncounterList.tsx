import { memo, useState } from 'react';
import { dispatch, useAppStore } from '../../store/appStore';
import { Button } from '../ui/Button';
import { EncounterEditor } from './EncounterEditor';
import styles from './Panels.module.css';

export const EncounterList = memo(function EncounterList() {
  const encounters = useAppStore((s) => s.encounters);
  const activeId = useAppStore((s) => s.activeEncounterId);

  const [creating, setCreating] = useState(false);

  return (
    <section className={styles.panel}>
      <header className={styles.panelHeader}>
        <h2>Encontros</h2>
        <Button size="sm" onClick={() => setCreating(true)}>
          + Novo
        </Button>
      </header>
      <ul className={styles.list}>
        {encounters.map((e) => (
          <li key={e.id}>
            <button
              type="button"
              className={styles.encounter}
              data-active={e.id === activeId || undefined}
              onClick={() => dispatch({ type: 'encounter/activate', encounterId: e.id })}
            >
              <span>{e.name}</span>
              <small>{e.combatants.length} combatentes</small>
            </button>
          </li>
        ))}
      </ul>
      {creating && <EncounterEditor suggestedName={`Encontro ${encounters.length + 1}`} onClose={() => setCreating(false)} />}
    </section>
  );
});
