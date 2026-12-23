import type { Action, ResourceKey } from './actions';
import type { AppState, Combatant, CombatantTemplate, Encounter } from '../domain/types';
import { clamp } from '../domain/rules';

const MAX_KEY: Record<ResourceKey, 'maxHp' | 'maxMp' | 'maxIp'> = {
  hp: 'maxHp',
  mp: 'maxMp',
  ip: 'maxIp',
};

export const instantiate = (template: CombatantTemplate, id: string, suffix = ''): Combatant => ({
  id,
  templateId: template.id,
  name: suffix ? `${template.name} ${suffix}` : template.name,
  side: template.side,
  level: template.level,
  rank: template.rank,
  avatar: template.avatar ?? null,
  monsterId: template.monsterId ?? null,
  color: template.color,
  hp: template.maxHp,
  maxHp: template.maxHp,
  mp: template.maxMp,
  maxMp: template.maxMp,
  ip: template.maxIp,
  maxIp: template.maxIp,
  statuses: [],
  hasActed: false,
  hidden: false,
});

/** Inimigos repetidos ganham sufixo A, B, C… como nos JRPGs. */
const nextSuffix = (encounter: Encounter, template: CombatantTemplate): string => {
  if (template.side !== 'enemy') return '';
  const count = encounter.combatants.filter((c) => c.templateId === template.id).length;
  return String.fromCharCode(65 + (count % 26));
};

const updateEncounter = (
  state: AppState,
  encounterId: string,
  update: (encounter: Encounter) => Encounter,
): AppState => ({
  ...state,
  encounters: state.encounters.map((e) => (e.id === encounterId ? update(e) : e)),
});

const updateCombatant = (
  state: AppState,
  encounterId: string,
  combatantId: string,
  update: (combatant: Combatant) => Combatant,
): AppState =>
  updateEncounter(state, encounterId, (e) => ({
    ...e,
    combatants: e.combatants.map((c) => (c.id === combatantId ? update(c) : c)),
  }));

const setResource = (c: Combatant, resource: ResourceKey, value: number): Combatant => ({
  ...c,
  [resource]: clamp(Math.round(value), 0, c[MAX_KEY[resource]]),
});

/**
 * Heróis são os mesmos personagens em todos os encontros: PV, PM, PI e condições acompanham o
 * personagem (mesma ficha), não o encontro. Monstros continuam independentes em cada encontro.
 */
const sharesState = (c: Combatant): c is Combatant & { templateId: string } => c.side === 'hero' && !!c.templateId;

const withHeroState = (target: Combatant, source: Pick<Combatant, 'hp' | 'mp' | 'ip' | 'statuses'>): Combatant => ({
  ...target,
  hp: clamp(source.hp, 0, target.maxHp),
  mp: clamp(source.mp, 0, target.maxMp),
  ip: clamp(source.ip, 0, target.maxIp),
  statuses: [...source.statuses],
});

/** Copia o estado de um herói para as outras instâncias da mesma ficha, em todos os encontros. */
const shareHeroState = (state: AppState, sources: Combatant[]): AppState => {
  const byTemplate = new Map(sources.filter(sharesState).map((c) => [c.templateId, c]));
  if (byTemplate.size === 0) return state;
  return {
    ...state,
    encounters: state.encounters.map((e) => ({
      ...e,
      combatants: e.combatants.map((c) => {
        const source = sharesState(c) ? byTemplate.get(c.templateId) : undefined;
        return source && source.id !== c.id ? withHeroState(c, source) : c;
      }),
    })),
  };
};

const findCombatant = (state: AppState, encounterId: string, combatantId: string) =>
  state.encounters.find((e) => e.id === encounterId)?.combatants.find((c) => c.id === combatantId);

/** Aplica a mudança num combatente e, se for herói, leva o novo estado para os outros encontros. */
const updateAndShare = (
  state: AppState,
  encounterId: string,
  combatantId: string,
  update: (combatant: Combatant) => Combatant,
): AppState => {
  const next = updateCombatant(state, encounterId, combatantId, update);
  const changed = findCombatant(next, encounterId, combatantId);
  return changed ? shareHeroState(next, [changed]) : next;
};

/** Propaga alterações de ficha para instâncias já colocadas em encontros, preservando o estado de combate. */
const syncInstances = (state: AppState, template: CombatantTemplate): Encounter[] =>
  state.encounters.map((e) => ({
    ...e,
    combatants: e.combatants.map((c) =>
      c.templateId !== template.id
        ? c
        : {
            ...c,
            side: template.side,
            level: template.level,
            rank: template.rank,
            avatar: template.avatar ?? null,
            monsterId: template.monsterId ?? null,
            color: template.color,
            maxHp: template.maxHp,
            maxMp: template.maxMp,
            maxIp: template.maxIp,
            hp: Math.min(c.hp, template.maxHp),
            mp: Math.min(c.mp, template.maxMp),
            ip: Math.min(c.ip, template.maxIp),
          },
    ),
  }));

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'state/replace':
      return action.state;

    case 'template/upsert': {
      const exists = state.library.some((t) => t.id === action.template.id);
      const library = exists
        ? state.library.map((t) => (t.id === action.template.id ? action.template : t))
        : [...state.library, action.template];
      return { ...state, library, encounters: exists ? syncInstances(state, action.template) : state.encounters };
    }

    case 'template/remove':
      return { ...state, library: state.library.filter((t) => t.id !== action.templateId) };

    case 'encounter/create':
      return {
        ...state,
        encounters: [...state.encounters, { id: action.id, name: action.name, background: action.background, round: 1, showEnemyHp: false, combatants: [] }],
        activeEncounterId: action.id,
      };

    case 'encounter/update':
      return updateEncounter(state, action.encounterId, (e) => ({ ...e, name: action.name, background: action.background }));

    case 'encounter/toggleEnemyHp':
      return updateEncounter(state, action.encounterId, (e) => ({ ...e, showEnemyHp: !e.showEnemyHp }));

    case 'encounter/toggleNpc':
      return updateEncounter(state, action.encounterId, (e) => {
        const current = e.npcs ?? [];
        const leaving = current.includes(action.npcId);
        return {
          ...e,
          npcs: leaving ? current.filter((id) => id !== action.npcId) : [...current, action.npcId],
          // Tirar o NPC de cena fecha o retrato dele.
          portraitNpcId: leaving && e.portraitNpcId === action.npcId ? null : (e.portraitNpcId ?? null),
        };
      });

    case 'encounter/select':
      return updateEncounter(state, action.encounterId, (e) => ({ ...e, selectedId: action.combatantId }));

    case 'encounter/setPortrait':
      return updateEncounter(state, action.encounterId, (e) => ({ ...e, portraitNpcId: action.npcId }));

    case 'encounter/remove': {
      const encounters = state.encounters.filter((e) => e.id !== action.encounterId);
      const activeEncounterId =
        state.activeEncounterId === action.encounterId ? (encounters[0]?.id ?? null) : state.activeEncounterId;
      return { ...state, encounters, activeEncounterId };
    }

    case 'encounter/duplicate': {
      const source = state.encounters.find((e) => e.id === action.encounterId);
      if (!source) return state;
      const copy: Encounter = {
        ...source,
        id: action.newId,
        name: `${source.name} (cópia)`,
        combatants: source.combatants.map((c, i) => ({ ...c, id: `${action.newId}:${i}` })),
      };
      return { ...state, encounters: [...state.encounters, copy], activeEncounterId: copy.id };
    }

    case 'encounter/activate': {
      // Os heróis chegam ao encontro como estavam no anterior (cobre dados salvos antes da partilha).
      const previous = state.encounters.find((e) => e.id === state.activeEncounterId);
      const next = { ...state, activeEncounterId: action.encounterId };
      return previous ? shareHeroState(next, previous.combatants) : next;
    }

    case 'encounter/nextRound':
      return updateEncounter(state, action.encounterId, (e) => ({
        ...e,
        round: e.round + 1,
        combatants: e.combatants.map((c) => ({ ...c, hasActed: false })),
      }));

    case 'encounter/resetRound':
      return updateEncounter(state, action.encounterId, (e) => ({
        ...e,
        round: 1,
        combatants: e.combatants.map((c) => ({ ...c, hasActed: false })),
      }));

    case 'encounter/restoreAll': {
      const restored = updateEncounter(state, action.encounterId, (e) => ({
        ...e,
        round: 1,
        combatants: e.combatants.map((c) => ({
          ...c,
          hp: c.maxHp,
          mp: c.maxMp,
          ip: c.maxIp,
          statuses: [],
          hasActed: false,
        })),
      }));
      return shareHeroState(restored, restored.encounters.find((e) => e.id === action.encounterId)?.combatants ?? []);
    }

    case 'combatant/addFromTemplate': {
      const template = state.library.find((t) => t.id === action.templateId);
      if (!template) return state;
      // Um herói entra com o PV/PM/PI e as condições que já tem em outro encontro.
      const existing =
        template.side === 'hero' ? state.encounters.flatMap((e) => e.combatants).find((c) => c.templateId === template.id) : undefined;
      return updateEncounter(state, action.encounterId, (e) => {
        const instance = instantiate(template, action.id, nextSuffix(e, template));
        return { ...e, combatants: [...e.combatants, existing ? withHeroState(instance, existing) : instance] };
      });
    }

    case 'combatant/remove':
      return updateEncounter(state, action.encounterId, (e) => ({
        ...e,
        combatants: e.combatants.filter((c) => c.id !== action.combatantId),
        selectedId: e.selectedId === action.combatantId ? null : (e.selectedId ?? null),
      }));

    case 'combatant/adjust':
      return updateAndShare(state, action.encounterId, action.combatantId, (c) =>
        setResource(c, action.resource, c[action.resource] + action.delta),
      );

    case 'combatant/set':
      return updateAndShare(state, action.encounterId, action.combatantId, (c) =>
        setResource(c, action.resource, action.value),
      );

    case 'combatant/toggleStatus':
      return updateAndShare(state, action.encounterId, action.combatantId, (c) => ({
        ...c,
        statuses: c.statuses.includes(action.status)
          ? c.statuses.filter((s) => s !== action.status)
          : [...c.statuses, action.status],
      }));

    case 'combatant/toggleActed':
      return updateCombatant(state, action.encounterId, action.combatantId, (c) => ({ ...c, hasActed: !c.hasActed }));

    case 'combatant/toggleHidden':
      return updateCombatant(state, action.encounterId, action.combatantId, (c) => ({ ...c, hidden: !c.hidden }));

    case 'combatant/cue':
      return updateCombatant(state, action.encounterId, action.combatantId, (c) => ({
        ...c,
        cue: { kind: action.kind, id: action.id },
      }));

    case 'combatant/move':
      return updateEncounter(state, action.encounterId, (e) => {
        const list = [...e.combatants];
        const from = list.findIndex((c) => c.id === action.combatantId);
        const current = list[from];
        if (!current) return e;
        // Move apenas entre combatentes do mesmo lado, para manter a formação.
        let to = from + action.direction;
        while (to >= 0 && to < list.length && list[to]?.side !== current.side) to += action.direction;
        const target = list[to];
        if (!target) return e;
        list[to] = current;
        list[from] = target;
        return { ...e, combatants: list };
      });

    case 'combatant/patch':
      return updateCombatant(state, action.encounterId, action.combatantId, (c) => ({ ...c, ...action.patch }));

    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
