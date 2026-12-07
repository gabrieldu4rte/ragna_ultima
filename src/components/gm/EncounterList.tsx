import { memo } from 'react';
import { createId } from '../../lib/id';
import { dispatch, useAppStore } from '../../store/appStore';
import { Button } from '../ui/Button';
import styles from './Panels.module.css';

export const EncounterList = memo(function EncounterList() {
  const encounters = useAppStore((s) => s.encounters);
  const activeId = useAppStore((s) => s.activeEncounterId);

  const create = () => {
    const name = prompt('Nome do encontro:', `Encontro ${encounters.length + 1}`);
    if (name?.trim()) dispatch({ type: 'encounter/create', id: createId(), name: name.trim() });
  };

  return (
    <section className={styles.panel}>
      <header className={styles.panelHeader}>
        <h2>Encontros</h2>
        <Button size="sm" onClick={create}>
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
    </section>
  );
});
