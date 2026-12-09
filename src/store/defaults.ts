import type { AppState, CombatantTemplate } from '../domain/types';
import { createDefaultAvatar } from '../avatar/catalog';

/** Fichas de exemplo: heróis montados por classe + cabelo e monstros de /sprite-bank/monsters. */
const sampleLibrary: CombatantTemplate[] = [
  { id: 'tpl-knight', name: 'Cavaleiro', side: 'hero', level: 5, maxHp: 60, maxMp: 40, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Knight', { color: 'Red', style: 0 }), monsterId: null, color: '#c0392b' },
  { id: 'tpl-priest', name: 'Sacerdote', side: 'hero', level: 5, maxHp: 45, maxMp: 60, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Priest', { color: 'Yellow', style: 3 }), monsterId: null, color: '#f1c40f' },
  { id: 'tpl-wizard', name: 'Bruxo', side: 'hero', level: 5, maxHp: 40, maxMp: 65, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Wizard', { color: 'Purple', style: 6 }), monsterId: null, color: '#8e44ad' },
  { id: 'tpl-hunter', name: 'Caçador', side: 'hero', level: 5, maxHp: 50, maxMp: 45, maxIp: 6, rank: 'soldier', avatar: createDefaultAvatar('Hunter', { color: 'Green', style: 9 }), monsterId: null, color: '#27ae60' },
  { id: 'tpl-spore', name: 'Esporo', side: 'enemy', level: 5, maxHp: 30, maxMp: 10, maxIp: 0, rank: 'soldier', avatar: null, monsterId: 'Spore', color: '#e0605a' },
  { id: 'tpl-hornet', name: 'Zangão', side: 'enemy', level: 6, maxHp: 35, maxMp: 10, maxIp: 0, rank: 'soldier', avatar: null, monsterId: 'Hornet', color: '#d9a23b' },
  { id: 'tpl-skel-archer', name: 'Esqueleto Arqueiro', side: 'enemy', level: 8, maxHp: 50, maxMp: 15, maxIp: 0, rank: 'soldier', avatar: null, monsterId: 'Skeleton (Archer)', color: '#9aa3b5' },
  { id: 'tpl-mistress', name: 'Abelha-Rainha', side: 'enemy', level: 15, maxHp: 120, maxMp: 60, maxIp: 0, rank: 'champion', avatar: null, monsterId: 'Mistress', color: '#e8b04a' },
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
