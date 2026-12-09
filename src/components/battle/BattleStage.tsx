import { memo, useMemo, type CSSProperties } from 'react';
import type { Combatant, Encounter } from '../../domain/types';
import { DEFAULT_FLOOR, findBackground } from '../../scene/backgrounds';
import { formation, type Slot } from '../../scene/formation';
import { SceneEffects } from '../../scene/SceneEffects';
import { BattleUnit } from './BattleUnit';
import { BattlePanel } from './BattlePanel';
import styles from './BattleStage.module.css';

interface BattleStageProps {
  encounter: Encounter;
  gmView?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

const slotStyle = ({ x, y, depth }: Slot): CSSProperties =>
  ({
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    zIndex: Math.round(y * 100),
    '--depth': depth,
  }) as CSSProperties;

/**
 * Cena 16:9 que se ajusta ao espaço disponível. As unidades pisam na faixa de chão do cenário e
 * tudo (sprites, textos, janelas) escala com a altura da cena, então nada escapa dela.
 * Em telas largas a janela de status fica sobre a base da cena; em telas mais altas que 16:9
 * (tablet 4:3, retrato) ela vai para baixo da cena, aproveitando o espaço que sobraria.
 */
export const BattleStage = memo(function BattleStage({ encounter, gmView = false, selectedId, onSelect }: BattleStageProps) {
  const background = findBackground(encounter.background);
  const floor = background?.floor ?? DEFAULT_FLOOR;

  const { heroes, enemies } = useMemo(() => {
    const visible = gmView ? encounter.combatants : encounter.combatants.filter((c) => !c.hidden);
    return {
      heroes: visible.filter((c) => c.side === 'hero'),
      enemies: visible.filter((c) => c.side === 'enemy'),
    };
  }, [encounter.combatants, gmView]);

  const placed = useMemo(() => {
    const place = (list: Combatant[]) => {
      const slots = formation(list.length, list[0]?.side ?? 'hero', floor);
      return list.map((c, i) => ({ combatant: c, slot: slots[i]! }));
    };
    return [...place(enemies), ...place(heroes)];
  }, [enemies, heroes, floor]);

  const style = background ? ({ '--stage-bg': `url("${background.url}")` } as CSSProperties) : undefined;

  return (
    <div className={styles.viewport}>
      <div className={styles.frame} style={{ '--rows': Math.max(1, heroes.length, Math.ceil(enemies.length / 2)) } as CSSProperties}>
        <section className={styles.stage} style={style} data-custom-bg={!!background || undefined} aria-label={encounter.name}>
          <header className={styles.banner}>
            <span>{encounter.name}</span>
            <span className={styles.round}>Rodada {encounter.round}</span>
          </header>

          {background && <SceneEffects lights={background.lights} mists={background.mists} />}

          {placed.map(({ combatant: c, slot }) => (
            <div key={c.id} className={styles.slot} style={slotStyle(slot)}>
              <BattleUnit
                combatant={c}
                // Heróis já têm PV/PM/PI na janela de baixo; sob os pés fica só o nome.
                showHp={c.side === 'enemy' && (gmView || encounter.showEnemyHp)}
                gmView={gmView}
                selected={selectedId === c.id}
                onSelect={onSelect}
              />
            </div>
          ))}
        </section>

        <BattlePanel heroes={heroes} enemies={enemies} />
      </div>
    </div>
  );
});
