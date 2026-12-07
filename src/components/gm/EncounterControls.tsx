import { memo, type ChangeEvent } from 'react';
import type { Encounter } from '../../domain/types';
import { createId } from '../../lib/id';
import { putImage } from '../../lib/imageStore';
import { dispatch } from '../../store/appStore';
import { Button } from '../ui/Button';
import styles from './Panels.module.css';

export const EncounterControls = memo(function EncounterControls({ encounter }: { encounter: Encounter }) {
  const encounterId = encounter.id;

  const rename = () => {
    const name = prompt('Novo nome do encontro:', encounter.name);
    if (name?.trim()) dispatch({ type: 'encounter/rename', encounterId, name: name.trim() });
  };

  const remove = () => {
    if (confirm(`Excluir o encontro "${encounter.name}"?`)) dispatch({ type: 'encounter/remove', encounterId });
  };

  const restore = () => {
    if (confirm('Restaurar PV/PM/PI de todos e limpar status?')) dispatch({ type: 'encounter/restoreAll', encounterId });
  };

  const uploadBackground = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const background = await putImage(createId(), file);
    dispatch({ type: 'encounter/setBackground', encounterId, background });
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
          title="Mostra as barras de PV dos inimigos no telão"
        >
          PV inimigo visível
        </Button>
        <Button size="sm" onClick={restore}>
          Restaurar tudo
        </Button>
      </div>

      <label>
        Cenário (URL ou /backgrounds/arquivo.png)
        <input
          value={encounter.background.startsWith('idb:') ? '(imagem enviada)' : encounter.background}
          readOnly={encounter.background.startsWith('idb:')}
          placeholder="Vazio = campo padrão"
          onChange={(e) => dispatch({ type: 'encounter/setBackground', encounterId, background: e.target.value.trim() })}
        />
      </label>
      <div className={styles.buttonRow}>
        <label className={styles.fileButton}>
          Enviar cenário
          <input type="file" accept="image/*" className="sr-only" onChange={uploadBackground} />
        </label>
        {encounter.background && (
          <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'encounter/setBackground', encounterId, background: '' })}>
            Limpar cenário
          </Button>
        )}
      </div>

      <div className={styles.buttonRow}>
        <Button size="sm" variant="ghost" onClick={rename}>
          Renomear
        </Button>
        <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'encounter/duplicate', encounterId, newId: createId() })}>
          Duplicar
        </Button>
        <Button size="sm" variant="danger" onClick={remove}>
          Excluir
        </Button>
      </div>
    </section>
  );
});
