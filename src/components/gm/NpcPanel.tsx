import { memo } from 'react';
import type { Encounter } from '../../domain/types';
import { npcs } from '../../npc/catalog';
import { dispatch } from '../../store/appStore';
import { Button } from '../ui/Button';
import panels from './Panels.module.css';
import styles from './NpcPanel.module.css';

/** NPCs de /sprite-bank/npcs: colocar na cena e abrir o retrato no telão. */
export const NpcPanel = memo(function NpcPanel({ encounter }: { encounter: Encounter }) {
  if (npcs.length === 0) return null;
  const inScene = encounter.npcs ?? [];
  const portrait = encounter.portraitNpcId ?? null;
  const encounterId = encounter.id;

  return (
    <section className={panels.panel}>
      <header className={panels.panelHeader}>
        <h2>NPCs</h2>
      </header>
      <ul className={panels.list}>
        {npcs.map((npc) => {
          const placed = inScene.includes(npc.id);
          const open = portrait === npc.id;
          return (
            <li key={npc.id} className={styles.item}>
              <img className={styles.thumb} src={npc.spriteUrl} alt="" />
              <span className={panels.itemName}>
                {npc.label}
                <small>{open ? 'Retrato aberto' : placed ? 'Na cena' : 'Fora da cena'}</small>
              </span>
              <Button
                size="sm"
                active={placed}
                onClick={() => dispatch({ type: 'encounter/toggleNpc', encounterId, npcId: npc.id })}
                title={placed ? 'Tirar da cena' : 'Colocar na cena'}
              >
                {placed ? 'Na cena' : '+ Cena'}
              </Button>
              {npc.portraitUrl && (
                <Button
                  size="sm"
                  variant={open ? 'primary' : undefined}
                  onClick={() => dispatch({ type: 'encounter/setPortrait', encounterId, npcId: open ? null : npc.id })}
                  title={open ? 'Fechar o retrato no telão' : 'Mostrar o retrato no telão'}
                >
                  {open ? 'Fechar retrato' : 'Retrato'}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
});
