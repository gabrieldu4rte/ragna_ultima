import { memo } from 'react';
import type { Combatant } from '../../domain/types';
import { isDefeated, isInCrisis } from '../../domain/rules';
import { Meter } from '../ui/Meter';
import styles from './Panels.module.css';

interface RosterProps {
  combatants: Combatant[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const Roster = memo(function Roster({ combatants, selectedId, onSelect }: RosterProps) {
  if (combatants.length === 0) {
    return <p className={styles.empty}>Adicione heróis e monstros pela biblioteca (botão +).</p>;
  }
  return (
    <ul className={styles.list}>
      {combatants.map((c) => (
        <li key={c.id}>
          <button
            type="button"
            className={styles.rosterItem}
            data-selected={c.id === selectedId || undefined}
            data-hidden={c.hidden || undefined}
            data-defeated={isDefeated(c) || undefined}
            onClick={() => onSelect(c.id)}
          >
            <span>
              {c.side === 'hero' ? '🛡' : '👾'} {c.name}
              {c.hasActed ? ' ✓' : ''}
            </span>
            <Meter value={c.hp} max={c.maxHp} kind="hp" crisis={isInCrisis(c)} />
          </button>
        </li>
      ))}
    </ul>
  );
});
