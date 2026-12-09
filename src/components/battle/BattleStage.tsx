import { memo, useMemo, type CSSProperties } from 'react';
import type { Encounter } from '../../domain/types';
import { useImageUrl } from '../../hooks/useImageUrl';
import { BattleUnit } from './BattleUnit';
import { BattlePanel } from './BattlePanel';
import styles from './BattleStage.module.css';

/** Inimigos por coluna; acima disso a fila continua numa segunda coluna, mais ao fundo. */
const ENEMIES_PER_COLUMN = 4;

interface BattleStageProps {
  encounter: Encounter;
  gmView?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

export const BattleStage = memo(function BattleStage({ encounter, gmView = false, selectedId, onSelect }: BattleStageProps) {
  const background = useImageUrl(encounter.background);

  const { heroes, enemies } = useMemo(() => {
    const visible = gmView ? encounter.combatants : encounter.combatants.filter((c) => !c.hidden);
    return {
      heroes: visible.filter((c) => c.side === 'hero'),
      enemies: visible.filter((c) => c.side === 'enemy'),
    };
  }, [encounter.combatants, gmView]);

  const style = background ? ({ '--stage-bg': `url("${background}")` } as CSSProperties) : undefined;

  return (
    <section className={styles.stage} style={style} data-custom-bg={!!background || undefined} aria-label={encounter.name}>
      <header className={styles.banner}>
        <span>{encounter.name}</span>
        <span className={styles.round}>Rodada {encounter.round}</span>
      </header>

      <div className={styles.field}>
        <div className={styles.enemies} style={{ '--count': enemies.length } as CSSProperties}>
          {enemies.map((c, index) => (
            <div key={c.id} className={styles.enemySlot} style={{ '--i': index % ENEMIES_PER_COLUMN } as CSSProperties}>
              <BattleUnit
                combatant={c}
                showHp={gmView || encounter.showEnemyHp}
                gmView={gmView}
                selected={selectedId === c.id}
                onSelect={onSelect}
              />
            </div>
          ))}
        </div>
        <div className={styles.heroes}>
          {heroes.map((c, index) => (
            <div key={c.id} className={styles.heroSlot} style={{ '--i': index } as CSSProperties}>
              <BattleUnit combatant={c} showHp gmView={gmView} selected={selectedId === c.id} onSelect={onSelect} />
            </div>
          ))}
        </div>
      </div>

      <BattlePanel heroes={heroes} enemies={enemies} />
    </section>
  );
});
