import { memo } from 'react';
import type { Combatant } from '../../domain/types';
import { isDefeated, isInCrisis } from '../../domain/rules';
import { useValueDeltas } from '../../hooks/useValueDeltas';
import { usePose } from '../../hooks/usePose';
import { AvatarCanvas } from '../../avatar/AvatarCanvas';
import { MonsterCanvas } from '../../monster/MonsterCanvas';
import { findMonster, monsterAttackMs } from '../../monster/catalog';
import { PlaceholderSprite } from './PlaceholderSprite';
import { StatusBadges } from './StatusBadges';
import { Meter } from '../ui/Meter';
import styles from './BattleUnit.module.css';

interface BattleUnitProps {
  combatant: Combatant;
  showHp: boolean;
  /** Visão do mestre: ocultos aparecem translúcidos e a unidade é clicável. */
  gmView?: boolean;
  selected?: boolean;
  onSelect?: (id: string) => void;
}

export const BattleUnit = memo(function BattleUnit({ combatant, showHp, gmView = false, selected = false, onSelect }: BattleUnitProps) {
  const deltas = useValueDeltas(combatant.hp);
  const monster = combatant.avatar ? undefined : findMonster(combatant.monsterId);
  const pose = usePose(combatant, monster ? monsterAttackMs(monster) : undefined);
  const defeated = isDefeated(combatant);
  const crisis = isInCrisis(combatant);
  // Sprites de RO olham para a esquerda; inimigos (lado esquerdo) são espelhados para encarar os heróis.
  const mirror = combatant.side === 'enemy';
  const avatar = combatant.avatar;

  const content = (
    <>
      <div className={styles.popups} aria-live="polite">
        {deltas.map((d) => (
          <span key={d.id} className={styles.popup} data-heal={d.amount > 0 || undefined}>
            {Math.abs(d.amount)}
          </span>
        ))}
      </div>
      <div className={styles.figure}>
        {avatar ? (
          <AvatarCanvas avatar={avatar} pose={pose} mirror={mirror} />
        ) : monster ? (
          <MonsterCanvas monsterId={monster.id} pose={pose} mirror={mirror} />
        ) : (
          <PlaceholderSprite name={combatant.name} color={combatant.color} side={combatant.side} />
        )}
      </div>
      <div className={styles.label}>
        <span className={styles.name}>{combatant.name}</span>
        {showHp && (
          // PV e PM do inimigo visíveis (ex.: após a ação Estudar): número + barra em uma linha cada.
          <dl className={styles.stats}>
            <dt>PV</dt>
            <dd>
              <span>
                {combatant.hp}/{combatant.maxHp}
              </span>
              <Meter value={combatant.hp} max={combatant.maxHp} kind="hp" crisis={crisis} />
            </dd>
            {combatant.maxMp > 0 && (
              <>
                <dt>PM</dt>
                <dd>
                  <span>
                    {combatant.mp}/{combatant.maxMp}
                  </span>
                  <Meter value={combatant.mp} max={combatant.maxMp} kind="mp" />
                </dd>
              </>
            )}
          </dl>
        )}
        <StatusBadges statuses={combatant.statuses} />
      </div>
    </>
  );

  const stateProps = {
    'data-side': combatant.side,
    'data-pose': pose,
    // Personagens e monstros têm quadro próprio de KO; o marcador genérico usa a queda via CSS.
    'data-posed': avatar || monster ? true : undefined,
    'data-defeated': defeated || undefined,
    'data-crisis': crisis || undefined,
    'data-acted': combatant.hasActed || undefined,
    'data-hidden': combatant.hidden || undefined,
    'data-selected': selected || undefined,
  };

  return gmView && onSelect ? (
    <button type="button" className={styles.unit} {...stateProps} onClick={() => onSelect(combatant.id)}>
      {content}
    </button>
  ) : (
    <div className={styles.unit} {...stateProps}>
      {content}
    </div>
  );
});
