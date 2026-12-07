/** Lado do campo de batalha. Heróis à direita, inimigos à esquerda (estilo FF clássico). */
export type Side = 'hero' | 'enemy';

/** Rank de NPC em Fabula Ultima. */
export type Rank = 'soldier' | 'elite' | 'champion';

/** Condições de status de Fabula Ultima. */
export type StatusId = 'dazed' | 'enraged' | 'poisoned' | 'shaken' | 'slow' | 'weak';

/**
 * Configuração de uma animação em sprite sheet.
 * Os quadros são lidos da esquerda para a direita, a partir de (offsetX, offsetY).
 */
export interface SpriteConfig {
  /** URL, caminho em /public (ex.: /sprites/poring.png) ou referência `idb:<id>` a uma imagem enviada. */
  src: string;
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
  fps: number;
  offsetX: number;
  offsetY: number;
  /** Escala de exibição (pixel art fica nítida em inteiros). */
  scale: number;
  /** Espelha horizontalmente para encarar o lado oposto. */
  flip: boolean;
}

/**
 * Personagem montado a partir das folhas de RO: corpo da classe + cabeça/penteado + cor do cabelo.
 * Os ids referenciam o catálogo gerado a partir de /sprite-bank/classes.
 */
export interface AvatarConfig {
  /** Ex.: "Male/Knight". */
  bodyId: string;
  /** Família de cabeças, ex.: "Male _ Original". */
  headFamily: string;
  /** Cor do cabelo (nome do arquivo), ex.: "Red". */
  hairColor: string;
  /** Linha da folha de cabeças (cada linha é um penteado). */
  hairStyle: number;
  headOffsetX: number;
  headOffsetY: number;
  scale: number;
}

/** Animações disparadas pelo mestre e reproduzidas no telão. */
export type CueKind = 'attack' | 'cast';

export interface Cue {
  kind: CueKind;
  /** Identificador único do disparo, para tocar de novo a mesma ação. */
  id: number;
}

/** Ficha reutilizável (biblioteca): personagem de jogador ou monstro. */
export interface CombatantTemplate {
  id: string;
  name: string;
  side: Side;
  level: number;
  maxHp: number;
  maxMp: number;
  /** Pontos de Inventário — apenas personagens de jogador. */
  maxIp: number;
  rank: Rank;
  /** Tem prioridade sobre `sprite` quando definido. */
  avatar: AvatarConfig | null;
  sprite: SpriteConfig | null;
  /** Cor do marcador usado quando não há sprite. */
  color: string;
}

/** Instância de uma ficha dentro de um encontro, com estado mutável de combate. */
export interface Combatant {
  id: string;
  templateId: string | null;
  name: string;
  side: Side;
  level: number;
  rank: Rank;
  avatar: AvatarConfig | null;
  sprite: SpriteConfig | null;
  color: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  ip: number;
  maxIp: number;
  statuses: StatusId[];
  hasActed: boolean;
  /** Ocultos não aparecem na tela dos jogadores (emboscadas, reforços). */
  hidden: boolean;
  /** Última ação disparada (ataque/magia) — o telão anima quando o id muda. */
  cue?: Cue | null;
}

export interface Encounter {
  id: string;
  name: string;
  /** Imagem de fundo (URL, /public ou idb:). Vazio usa o cenário padrão. */
  background: string;
  round: number;
  /** Exibe barras de PV dos inimigos para os jogadores (ex.: após a ação Estudar). */
  showEnemyHp: boolean;
  combatants: Combatant[];
}

export interface AppState {
  version: 1;
  library: CombatantTemplate[];
  encounters: Encounter[];
  activeEncounterId: string | null;
}
