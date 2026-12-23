import { describe, expect, it } from 'vitest';
import { reducer } from './reducer';
import { createInitialState } from './defaults';
import type { AppState } from '../domain/types';
import { isInCrisis } from '../domain/rules';

const ENC = 'enc-prontera';

const withSpores = (): AppState => {
  let s = createInitialState();
  s = reducer(s, { type: 'combatant/addFromTemplate', encounterId: ENC, templateId: 'tpl-spore', id: 'p1' });
  s = reducer(s, { type: 'combatant/addFromTemplate', encounterId: ENC, templateId: 'tpl-spore', id: 'p2' });
  s = reducer(s, { type: 'combatant/addFromTemplate', encounterId: ENC, templateId: 'tpl-knight', id: 'h1' });
  return s;
};

const combatants = (s: AppState) => s.encounters.find((e) => e.id === ENC)!.combatants;

describe('reducer', () => {
  it('adiciona inimigos repetidos com sufixo de letra', () => {
    expect(combatants(withSpores()).map((c) => c.name)).toEqual(['Esporo A', 'Esporo B', 'Cavaleiro']);
  });

  it('limita PV entre 0 e o máximo', () => {
    let s = withSpores();
    s = reducer(s, { type: 'combatant/adjust', encounterId: ENC, combatantId: 'p1', resource: 'hp', delta: -999 });
    expect(combatants(s)[0]!.hp).toBe(0);
    s = reducer(s, { type: 'combatant/adjust', encounterId: ENC, combatantId: 'p1', resource: 'hp', delta: 999 });
    expect(combatants(s)[0]!.hp).toBe(30);
  });

  it('próxima rodada reseta quem já agiu', () => {
    let s = withSpores();
    s = reducer(s, { type: 'combatant/toggleActed', encounterId: ENC, combatantId: 'h1' });
    expect(combatants(s)[2]!.hasActed).toBe(true);
    s = reducer(s, { type: 'encounter/nextRound', encounterId: ENC });
    expect(combatants(s)[2]!.hasActed).toBe(false);
    expect(s.encounters[0]!.round).toBe(2);
  });

  it('move combatentes apenas entre o mesmo lado', () => {
    let s = withSpores();
    s = reducer(s, { type: 'combatant/move', encounterId: ENC, combatantId: 'p2', direction: 1 });
    expect(combatants(s).map((c) => c.id)).toEqual(['p1', 'p2', 'h1']);
    s = reducer(s, { type: 'combatant/move', encounterId: ENC, combatantId: 'p2', direction: -1 });
    expect(combatants(s).map((c) => c.id)).toEqual(['p2', 'p1', 'h1']);
  });

  it('editar a ficha propaga para instâncias preservando o dano', () => {
    let s = withSpores();
    s = reducer(s, { type: 'combatant/adjust', encounterId: ENC, combatantId: 'p1', resource: 'hp', delta: -10 });
    const tpl = s.library.find((t) => t.id === 'tpl-spore')!;
    s = reducer(s, { type: 'template/upsert', template: { ...tpl, maxHp: 15, color: '#000' } });
    expect(combatants(s)[0]).toMatchObject({ hp: 15, maxHp: 15, color: '#000' });
  });

  it('mantém a referência quando nada muda', () => {
    const s = withSpores();
    expect(reducer(s, { type: 'combatant/addFromTemplate', encounterId: ENC, templateId: 'nope', id: 'x' })).toBe(s);
  });
});

describe('regras', () => {
  it('crise com PV ≤ metade', () => {
    expect(isInCrisis({ hp: 15, maxHp: 30 })).toBe(true);
    expect(isInCrisis({ hp: 16, maxHp: 30 })).toBe(false);
    expect(isInCrisis({ hp: 0, maxHp: 30 })).toBe(false);
  });

  it('coloca NPCs em cena e abre/fecha o retrato; tirar o NPC fecha o retrato dele', () => {
    const enc = (st: AppState) => st.encounters.find((e) => e.id === ENC)!;
    let s = reducer(createInitialState(), { type: 'encounter/toggleNpc', encounterId: ENC, npcId: 'lime' });
    expect(enc(s).npcs).toEqual(['lime']);
    s = reducer(s, { type: 'encounter/setPortrait', encounterId: ENC, npcId: 'lime' });
    expect(enc(s).portraitNpcId).toBe('lime');
    s = reducer(s, { type: 'encounter/toggleNpc', encounterId: ENC, npcId: 'lime' });
    expect(enc(s).npcs).toEqual([]);
    expect(enc(s).portraitNpcId).toBeNull();
  });

  it('guarda a unidade selecionada no encontro e limpa ao removê-la', () => {
    const enc = (st: AppState) => st.encounters.find((e) => e.id === ENC)!;
    let s = reducer(withSpores(), { type: 'encounter/select', encounterId: ENC, combatantId: 'p1' });
    expect(enc(s).selectedId).toBe('p1');
    s = reducer(s, { type: 'combatant/remove', encounterId: ENC, combatantId: 'p2' });
    expect(enc(s).selectedId).toBe('p1');
    s = reducer(s, { type: 'combatant/remove', encounterId: ENC, combatantId: 'p1' });
    expect(enc(s).selectedId).toBeNull();
  });

  describe('heróis mantêm PV/PM/PI e condições entre encontros', () => {
    const OTHER = 'enc-2';
    const heroIn = (st: AppState, enc: string) => st.encounters.find((e) => e.id === enc)!.combatants.find((c) => c.templateId === 'tpl-knight')!;
    const twoEncounters = () => {
      let s = withSpores(); // Cavaleiro h1 em ENC
      s = reducer(s, { type: 'encounter/create', id: OTHER, name: 'Outro', background: '' });
      return reducer(s, { type: 'combatant/addFromTemplate', encounterId: OTHER, templateId: 'tpl-knight', id: 'h2' });
    };

    it('dano, PM, PI e condições aparecem no mesmo herói nos outros encontros', () => {
      let s = twoEncounters();
      s = reducer(s, { type: 'combatant/adjust', encounterId: ENC, combatantId: 'h1', resource: 'hp', delta: -25 });
      s = reducer(s, { type: 'combatant/set', encounterId: ENC, combatantId: 'h1', resource: 'mp', value: 7 });
      s = reducer(s, { type: 'combatant/adjust', encounterId: ENC, combatantId: 'h1', resource: 'ip', delta: -2 });
      s = reducer(s, { type: 'combatant/toggleStatus', encounterId: ENC, combatantId: 'h1', status: 'poisoned' });
      expect(heroIn(s, OTHER)).toMatchObject({ hp: 35, mp: 7, ip: 4, statuses: ['poisoned'] });
    });

    it('um herói adicionado a outro encontro chega como está', () => {
      let s = reducer(withSpores(), { type: 'combatant/adjust', encounterId: ENC, combatantId: 'h1', resource: 'hp', delta: -10 });
      s = reducer(s, { type: 'encounter/create', id: OTHER, name: 'Outro', background: '' });
      s = reducer(s, { type: 'combatant/addFromTemplate', encounterId: OTHER, templateId: 'tpl-knight', id: 'h2' });
      expect(heroIn(s, OTHER).hp).toBe(50);
    });

    it('trocar de encontro leva o estado do encontro anterior (dados salvos antes da partilha)', () => {
      let s = twoEncounters();
      // Simula dados antigos, com o mesmo herói diferente em cada encontro.
      s = {
        ...s,
        activeEncounterId: ENC,
        encounters: s.encounters.map((e) => (e.id === ENC ? { ...e, combatants: e.combatants.map((c) => (c.id === 'h1' ? { ...c, hp: 12 } : c)) } : e)),
      };
      s = reducer(s, { type: 'encounter/activate', encounterId: OTHER });
      expect(heroIn(s, OTHER).hp).toBe(12);
    });

    it('monstros continuam independentes em cada encontro', () => {
      let s = reducer(withSpores(), { type: 'encounter/create', id: OTHER, name: 'Outro', background: '' });
      s = reducer(s, { type: 'combatant/addFromTemplate', encounterId: OTHER, templateId: 'tpl-spore', id: 'p3' });
      s = reducer(s, { type: 'combatant/adjust', encounterId: ENC, combatantId: 'p1', resource: 'hp', delta: -20 });
      expect(s.encounters.find((e) => e.id === OTHER)!.combatants[0]!.hp).toBe(30);
    });
  });
});
