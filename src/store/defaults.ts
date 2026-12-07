import type { AppState, CombatantTemplate } from '../domain/types';
import { createDefaultAvatar } from '../avatar/catalog';

/**
 * Fichas de exemplo. Sem sprites — o mestre adiciona os seus pela biblioteca
 * (arquivo enviado, URL ou /public/sprites).
 */
const sampleLibrary: CombatantTemplate[] = [
  { id: 'tpl-knight', name: 'Cavaleiro', side: 'hero', level: 5, maxHp: 60, maxMp: 40, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Knight', { color: 'Red', style: 0 }), sprite: null, color: '#c0392b' },
  { id: 'tpl-priest', name: 'Sacerdote', side: 'hero', level: 5, maxHp: 45, maxMp: 60, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Priest', { color: 'Yellow', style: 3 }), sprite: null, color: '#f1c40f' },
  { id: 'tpl-wizard', name: 'Bruxo', side: 'hero', level: 5, maxHp: 40, maxMp: 65, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Wizard', { color: 'Purple', style: 6 }), sprite: null, color: '#8e44ad' },
  { id: 'tpl-hunter', name: 'Caçador', side: 'hero', level: 5, maxHp: 50, maxMp: 45, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Hunter', { color: 'Green', style: 9 }), sprite: null, color: '#27ae60' },
  { id: 'tpl-poring', name: 'Poring', side: 'enemy', level: 5, maxHp: 30, maxMp: 10, maxIp: 0, rank: 'soldier', avatar: null, sprite: null, color: '#ff8fb1' },
  { id: 'tpl-lunatic', name: 'Lunatic', side: 'enemy', level: 5, maxHp: 35, maxMp: 10, maxIp: 0, rank: 'soldier', avatar: null, sprite: null, color: '#f4f4f4' },
  { id: 'tpl-orc', name: 'Orc Guerreiro', side: 'enemy', level: 10, maxHp: 90, maxMp: 20, maxIp: 0, rank: 'elite', avatar: null, sprite: null, color: '#6b8e23' },
];

export const createInitialState = (): AppState => ({
  version: 1,
  library: sampleLibrary,
  encounters: [
    {
      id: 'enc-prontera',
      name: 'Campos de Prontera',
      background: '',
      round: 1,
      showEnemyHp: false,
      combatants: [],
    },
  ],
  activeEncounterId: 'enc-prontera',
});
