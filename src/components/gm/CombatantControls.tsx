import { memo, useState, type FormEvent } from 'react';
import type { Combatant } from '../../domain/types';
import { STATUSES, RANK_LABEL, isInCrisis } from '../../domain/rules';
import type { ResourceKey } from '../../store/actions';
import { dispatch } from '../../store/appStore';
import { Meter } from '../ui/Meter';
import { Button } from '../ui/Button';
import styles from './CombatantControls.module.css';

interface Props {
  encounterId: string;
  combatant: Combatant;
}

const RESOURCES: ReadonlyArray<{ key: ResourceKey; label: string; max: 'maxHp' | 'maxMp' | 'maxIp' }> = [
  { key: 'hp', label: 'PV', max: 'maxHp' },
  { key: 'mp', label: 'PM', max: 'maxMp' },
  { key: 'ip', label: 'PI', max: 'maxIp' },
];

export const CombatantControls = memo(function CombatantControls({ encounterId, combatant }: Props) {
  const [amount, setAmount] = useState('');
  const combatantId = combatant.id;
  const base = { encounterId, combatantId } as const;

  const apply = (resource: ResourceKey, sign: 1 | -1) => {
    const value = Math.abs(Math.floor(Number(amount)));
    if (!value) return;
    dispatch({ type: 'combatant/adjust', ...base, resource, delta: sign * value });
    setAmount('');
  };

  // Enter no campo aplica dano em PV, o caso mais comum durante o combate.
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    apply('hp', -1);
  };

  return (
    <div className={styles.controls}>
      <header className={styles.header}>
        <div>
          <strong>{combatant.name}</strong>
          <small>
            {combatant.side === 'hero' ? 'Herói' : RANK_LABEL[combatant.rank]} · Nv {combatant.level}
            {isInCrisis(combatant) && <span className={styles.crisis}> · CRISE</span>}
          </small>
        </div>
        <div className={styles.order}>
          <Button size="sm" variant="ghost" title="Mover para trás" onClick={() => dispatch({ type: 'combatant/move', ...base, direction: -1 })}>
            ▲
          </Button>
          <Button size="sm" variant="ghost" title="Mover para frente" onClick={() => dispatch({ type: 'combatant/move', ...base, direction: 1 })}>
            ▼
          </Button>
        </div>
      </header>

      <form className={styles.amount} onSubmit={handleSubmit}>
        <label className={styles.amountInput}>
          Valor
          <input type="number" min={0} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Ex.: 12 (Enter = dano em PV)" />
        </label>
      </form>

      {RESOURCES.filter(({ max }) => combatant[max] > 0).map(({ key, label, max }) => (
        <div key={key} className={styles.resource}>
          <span className={styles.resLabel}>{label}</span>
          <div className={styles.resBar}>
            <span>
              {combatant[key]}/{combatant[max]}
            </span>
            <Meter value={combatant[key]} max={combatant[max]} kind={key} crisis={key === 'hp' && isInCrisis(combatant)} />
          </div>
          <Button size="sm" variant="danger" onClick={() => apply(key, -1)} title={`Reduzir ${label}`}>
            −
          </Button>
          <Button size="sm" onClick={() => apply(key, 1)} title={`Recuperar ${label}`}>
            +
          </Button>
          <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'combatant/set', ...base, resource: key, value: combatant[max] })} title={`${label} cheio`}>
            ⟲
          </Button>
        </div>
      ))}

      <div className={styles.statuses} role="group" aria-label="Status">
        {STATUSES.map((s) => (
          <Button key={s.id} size="sm" active={combatant.statuses.includes(s.id)} onClick={() => dispatch({ type: 'combatant/toggleStatus', ...base, status: s.id })}>
            {s.label}
          </Button>
        ))}
      </div>

      <div className={styles.flags} role="group" aria-label="Animações no telão">
        <Button size="sm" onClick={() => dispatch({ type: 'combatant/cue', ...base, kind: 'attack', id: Date.now() })} disabled={combatant.hp <= 0}>
          ⚔ Atacar
        </Button>
        <Button size="sm" onClick={() => dispatch({ type: 'combatant/cue', ...base, kind: 'cast', id: Date.now() })} disabled={combatant.hp <= 0}>
          ✦ Magia
        </Button>
      </div>

      <div className={styles.flags}>
        <Button size="sm" active={combatant.hasActed} onClick={() => dispatch({ type: 'combatant/toggleActed', ...base })}>
          Já agiu
        </Button>
        <Button size="sm" active={combatant.hidden} onClick={() => dispatch({ type: 'combatant/toggleHidden', ...base })} title="Oculta do telão dos jogadores">
          Oculto
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => confirm(`Remover ${combatant.name} do encontro?`) && dispatch({ type: 'combatant/remove', ...base })}
        >
          Remover
        </Button>
      </div>
    </div>
  );
});
