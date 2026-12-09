import { memo, useState } from 'react';
import type { Encounter } from '../../domain/types';
import { createId } from '../../lib/id';
import { dispatch } from '../../store/appStore';
import { Button } from '../ui/Button';
import { EncounterEditor } from './EncounterEditor';
import { findBackground } from '../../scene/backgrounds';
import styles from './Panels.module.css';

export const EncounterControls = memo(function EncounterControls({ encounter }: { encounter: Encounter }) {
  const encounterId = encounter.id;

  const [editing, setEditing] = useState(false);

  const remove = () => {
    if (confirm(`Excluir o encontro "${encounter.name}"?`)) dispatch({ type: 'encounter/remove', encounterId });
  };

  const restore = () => {
    if (confirm('Restaurar PV/PM/PI de todos e limpar status?')) dispatch({ type: 'encounter/restoreAll', encounterId });
  };

  return (
    <section className={styles.panel}>
      <header className={styles.panelHeader}>
        <h2>Encontro</h2>
        <span className={styles.roundBadge}>Rodada {encounter.round}</span>
      </header>

      <div className={styles.buttonRow}>
        <Button variant="primary" onClick={() => dispatch({ type: 'encounter/nextRound', encounterId })}>
          Próxima rodada ▶
        </Button>
        <Button onClick={() => dispatch({ type: 'encounter/resetRound', encounterId })}>Reiniciar rodadas</Button>
      </div>

      <div className={styles.buttonRow}>
        <Button
          size="sm"
          active={encounter.showEnemyHp}
          onClick={() => dispatch({ type: 'encounter/toggleEnemyHp', encounterId })}
          title="Mostra PV e PM dos inimigos no telão (ex.: após a ação Estudar)"
        >
          PV/PM inimigo visível
        </Button>
        <Button size="sm" onClick={restore}>
          Restaurar tudo
        </Button>
      </div>

      <p className={styles.sceneInfo}>
        Cenário: <strong>{findBackground(encounter.background)?.label ?? 'Campo padrão'}</strong>
      </p>

      <div className={styles.buttonRow}>
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>
          Editar cena
        </Button>
        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'encounter/duplicate', encounterId, newId: createId() })}>
          Duplicar
        </Button>
        <Button size="sm" variant="danger" onClick={remove}>
          Excluir
        </Button>
      </div>
      {editing && <EncounterEditor encounter={encounter} onClose={() => setEditing(false)} />}
    </section>
  );
});
