import type { Combatant, Rank, StatusId } from './types';

export const STATUSES: ReadonlyArray<{ id: StatusId; label: string; short: string; color: string }> = [
  { id: 'dazed', label: 'Atordoado', short: 'ATD', color: '#c9a227' },
  { id: 'enraged', label: 'Enfurecido', short: 'ENF', color: '#d9452b' },
  { id: 'poisoned', label: 'Envenenado', short: 'VEN', color: '#7bbf3a' },
  { id: 'shaken', label: 'Abalado', short: 'ABL', color: '#8a6fd1' },
  { id: 'slow', label: 'Lento', short: 'LNT', color: '#3a8fd1' },
  { id: 'weak', label: 'Fraco', short: 'FRC', color: '#8f8f8f' },
];

export const STATUS_BY_ID = Object.fromEntries(STATUSES.map((s) => [s.id, s])) as Record<
  StatusId,
  (typeof STATUSES)[number]
>;

export const RANK_LABEL: Record<Rank, string> = {
  soldier: 'Soldado',
  elite: 'Elite',
  champion: 'Campeão',
};

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Em Fabula Ultima, uma criatura está em Crise com PV ≤ metade do máximo. */
export const isInCrisis = (c: Pick<Combatant, 'hp' | 'maxHp'>): boolean =>
  c.hp > 0 && c.hp <= Math.floor(c.maxHp / 2);

export const isDefeated = (c: Pick<Combatant, 'hp'>): boolean => c.hp <= 0;

export const percent = (value: number, max: number): number =>
  max <= 0 ? 0 : clamp((value / max) * 100, 0, 100);
