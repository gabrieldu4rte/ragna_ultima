import { memo, type Ref } from 'react';
import type { Combatant } from '../../domain/types';
import { isDefeated, isInCrisis } from '../../domain/rules';
import { Meter } from '../ui/Meter';
import styles from './BattlePanel.module.css';

interface BattlePanelProps {
  heroes: Combatant[];
  enemies: Combatant[];
  ref?: Ref<HTMLElement>;
}

/** Janela inferior no estilo dos JRPGs clássicos: inimigos à esquerda, grupo à direita. */
export const BattlePanel = memo(function BattlePanel({ heroes, enemies, ref }: BattlePanelProps) {
  return (
    <footer ref={ref} className={styles.panel}>
      <ul className={`${styles.window} ${styles.enemyList}`}>
        {enemies.length === 0 && <li className={styles.muted}>—</li>}
        {enemies.map((e) => (
          <li key={e.id} data-defeated={isDefeated(e) || undefined}>
            <span>{e.name}</span>
            {isInCrisis(e) && <span className={styles.crisis}>CRISE</span>}
          </li>
        ))}
      </ul>

      <table className={`${styles.window} ${styles.party}`}>
        <thead>
          <tr>
            <th scope="col">Nome</th>
            <th scope="col">PV</th>
            <th scope="col">PM</th>
            <th scope="col">PI</th>
          </tr>
        </thead>
        <tbody>
          {heroes.map((h) => {
            const crisis = isInCrisis(h);
            return (
              <tr key={h.id} data-defeated={isDefeated(h) || undefined} data-crisis={crisis || undefined} data-acted={h.hasActed || undefined}>
                <th scope="row">{h.name}</th>
                <td>
                  <div>
                    <span className={styles.value}>
                      {h.hp}/{h.maxHp}
                    </span>
                    <Meter value={h.hp} max={h.maxHp} kind="hp" crisis={crisis} />
                  </div>
                </td>
                <td>
                  <div>
                    <span className={styles.value}>
                      {h.mp}/{h.maxMp}
                    </span>
                    <Meter value={h.mp} max={h.maxMp} kind="mp" />
                  </div>
                </td>
                <td>
                  <div>
                    <span className={styles.value}>
                      {h.ip}/{h.maxIp}
                    </span>
                    <Meter value={h.ip} max={h.maxIp} kind="ip" />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </footer>
  );
});
