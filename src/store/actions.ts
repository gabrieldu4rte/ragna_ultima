import type { AppState, CombatantTemplate, Combatant, CueKind, StatusId } from '../domain/types';

export type ResourceKey = 'hp' | 'mp' | 'ip';

export type Action =
  | { type: 'state/replace'; state: AppState }
  // Biblioteca
  | { type: 'template/upsert'; template: CombatantTemplate }
  | { type: 'template/remove'; templateId: string }
  // Encontros
  | { type: 'encounter/create'; id: string; name: string; background: string }
  | { type: 'encounter/update'; encounterId: string; name: string; background: string }
  | { type: 'encounter/toggleEnemyHp'; encounterId: string }
  | { type: 'encounter/toggleNpc'; encounterId: string; npcId: string }
  | { type: 'encounter/setPortrait'; encounterId: string; npcId: string | null }
  | { type: 'encounter/select'; encounterId: string; combatantId: string | null }
  | { type: 'encounter/remove'; encounterId: string }
  | { type: 'encounter/duplicate'; encounterId: string; newId: string }
  | { type: 'encounter/activate'; encounterId: string }
  | { type: 'encounter/nextRound'; encounterId: string }
  | { type: 'encounter/resetRound'; encounterId: string }
  | { type: 'encounter/restoreAll'; encounterId: string }
  // Combatentes
  | { type: 'combatant/addFromTemplate'; encounterId: string; templateId: string; id: string }
  | { type: 'combatant/remove'; encounterId: string; combatantId: string }
  | { type: 'combatant/adjust'; encounterId: string; combatantId: string; resource: ResourceKey; delta: number }
  | { type: 'combatant/set'; encounterId: string; combatantId: string; resource: ResourceKey; value: number }
  | { type: 'combatant/toggleStatus'; encounterId: string; combatantId: string; status: StatusId }
  | { type: 'combatant/toggleActed'; encounterId: string; combatantId: string }
  | { type: 'combatant/toggleHidden'; encounterId: string; combatantId: string }
  | { type: 'combatant/cue'; encounterId: string; combatantId: string; kind: CueKind; id: number }
  | { type: 'combatant/move'; encounterId: string; combatantId: string; direction: -1 | 1 }
  | { type: 'combatant/patch'; encounterId: string; combatantId: string; patch: Partial<Pick<Combatant, 'name'>> };
