import { describe, expect, it } from 'vitest';
import { findMonster, monsterSequence, monsters } from './catalog';

describe('catálogo de monstros', () => {
  it('carrega as folhas da pasta que têm entrada em monsters.json', () => {
    expect(monsters.map((m) => m.id).sort()).toEqual(['Hornet', 'Mistress', 'Skeleton (Archer)', 'Spore']);
    for (const m of monsters) {
      for (const pose of ['idle', 'attack', 'hurt', 'dead'] as const) expect(m.rig[pose].length).toBeGreaterThan(0);
    }
  });

  it('a caixa de desenho cobre todos os quadros em torno do ponto de apoio', () => {
    for (const m of monsters) {
      for (const f of [...m.rig.idle, ...m.rig.attack, ...m.rig.hurt, ...m.rig.dead]) {
        expect(f.ax - f.x).toBeLessThanOrEqual(m.box.halfWidth);
        expect(f.x + f.w - f.ax).toBeLessThanOrEqual(m.box.halfWidth);
        expect(f.ay - f.y).toBeLessThanOrEqual(m.box.top);
        expect(f.y + f.h - f.ay).toBeLessThanOrEqual(m.box.bottom);
      }
    }
  });

  it('ataque toca uma vez, parado e magia ficam em loop, dano e KO usam um quadro', () => {
    const spore = findMonster('Spore')!;
    expect(monsterSequence(spore, 'attack')).toMatchObject({ loop: false, frames: spore.rig.attack });
    expect(monsterSequence(spore, 'cast')).toMatchObject({ loop: true, frames: spore.rig.idle });
    expect(monsterSequence(spore, 'dead').frames).toHaveLength(1);
    expect(findMonster('Poring')).toBeUndefined();
  });
});
