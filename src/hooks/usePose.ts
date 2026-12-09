import { useEffect, useRef, useState } from 'react';
import type { Combatant } from '../domain/types';
import { attackDurationMs, CAST_MS, HURT_MS, POSE_HOLD_MS, type Pose } from '../avatar/poses';

/** Quadros do ataque usados para estimar a duração quando a folha ainda não foi lida. */
const TYPICAL_ATTACK_FRAMES = 4;

/**
 * Deriva a pose atual: KO quando PV = 0; poses temporárias quando o mestre dispara uma ação
 * (cue) ou quando a unidade perde PV. Mudanças anteriores à montagem não reanimam.
 */
export function usePose(combatant: Pick<Combatant, 'hp' | 'cue'>, attackMs?: number): Pose {
  const [transient, setTransient] = useState<Pose | null>(null);
  const lastCueId = useRef(combatant.cue?.id);
  const lastHp = useRef(combatant.hp);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const play = (pose: Pose, ms: number) => {
    clearTimeout(timer.current);
    setTransient(pose);
    timer.current = setTimeout(() => setTransient(null), ms);
  };

  const cue = combatant.cue;
  useEffect(() => {
    if (!cue || cue.id === lastCueId.current) return;
    lastCueId.current = cue.id;
    if (cue.kind === 'attack') play('attack', attackMs !== undefined ? attackMs + POSE_HOLD_MS : attackDurationMs(TYPICAL_ATTACK_FRAMES));
    else play('cast', CAST_MS);
  }, [cue]);

  useEffect(() => {
    if (combatant.hp < lastHp.current && combatant.hp > 0) play('hurt', HURT_MS);
    lastHp.current = combatant.hp;
  }, [combatant.hp]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return combatant.hp <= 0 ? 'dead' : (transient ?? 'idle');
}
