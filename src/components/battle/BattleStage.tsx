import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Combatant, Encounter } from '../../domain/types';
import { dispatch } from '../../store/appStore';
import { DEFAULT_FLOOR, findBackground } from '../../scene/backgrounds';
import { formation, npcFormation, usableFloor, type Slot } from '../../scene/formation';
import { SceneEffects } from '../../scene/SceneEffects';
import { findNpc, type NpcEntry } from '../../npc/catalog';
import { NpcFigure } from '../../npc/NpcFigure';
import { Portrait } from '../../npc/Portrait';
import { BattleUnit, UnitLabel } from './BattleUnit';
import { BattlePanel } from './BattlePanel';
import styles from './BattleStage.module.css';

interface BattleStageProps {
  encounter: Encounter;
  gmView?: boolean;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

/** Espaço sob os pés para nome (e PV/PM dos inimigos), em fração da altura da cena (1/450 = 1 unidade). */
const LABEL_SPACE = 18 / 450;
const LABEL_SPACE_WITH_STATS = 46 / 450;

const slotStyle = ({ x, y, depth }: Slot): CSSProperties =>
  ({
    left: `${x * 100}%`,
    top: `${y * 100}%`,
    zIndex: Math.round(y * 100),
    '--depth': depth,
  }) as CSSProperties;

const labelStyle = ({ x, y }: Slot): CSSProperties => ({ left: `${x * 100}%`, top: `${y * 100}%` });

/**
 * Quanto da base da cena a janela de status cobre (telas largas, onde ela fica por cima), em fração
 * da altura. Em telas altas ela fica abaixo da cena e não cobre nada.
 */
function useCoveredBottom() {
  const stageRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [covered, setCovered] = useState(0);

  useEffect(() => {
    const stage = stageRef.current;
    const panel = panelRef.current;
    if (!stage || !panel) return;
    const measure = () => {
      const s = stage.getBoundingClientRect();
      const p = panel.getBoundingClientRect();
      const fraction = s.height > 0 ? Math.max(0, s.bottom - p.top) / s.height : 0;
      setCovered(Math.round(Math.min(fraction, 0.5) * 200) / 200);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(panel);
    return () => observer.disconnect();
  }, []);

  return { stageRef, panelRef, covered };
}

/**
 * Cena 16:9 que se ajusta ao espaço disponível. As unidades pisam na faixa de chão do cenário e
 * tudo (sprites, textos, janelas) escala com a altura da cena, então nada escapa dela.
 * Em telas largas a janela de status fica sobre a base da cena (e o chão útil termina acima dela);
 * em telas mais altas que 16:9 (tablet 4:3, retrato) ela vai para baixo da cena.
 * Nomes e PV/PM ficam numa camada acima das figuras, para nunca ficarem escondidos.
 */
export const BattleStage = memo(function BattleStage({ encounter, gmView = false, selectedId, onSelect }: BattleStageProps) {
  const background = findBackground(encounter.background);
  const { stageRef, panelRef, covered } = useCoveredBottom();
  // O mestre vê os rótulos exatamente como os jogadores; os números completos ficam no inspetor.
  const showEnemyStats = encounter.showEnemyHp;
  const floor = useMemo(
    () => usableFloor(background?.floor ?? DEFAULT_FLOOR, covered, showEnemyStats ? LABEL_SPACE_WITH_STATS : LABEL_SPACE),
    [background, covered, showEnemyStats],
  );

  const { heroes, enemies } = useMemo(() => {
    const visible = gmView ? encounter.combatants : encounter.combatants.filter((c) => !c.hidden);
    return {
      heroes: visible.filter((c) => c.side === 'hero'),
      enemies: visible.filter((c) => c.side === 'enemy'),
    };
  }, [encounter.combatants, gmView]);

  const placed = useMemo(() => {
    const place = (list: Combatant[]) => {
      const side = list[0]?.side ?? 'hero';
      const slots = formation(list.length, side, floor, side === 'enemy' && showEnemyStats);
      return list.map((c, i) => ({ combatant: c, slot: slots[i]! }));
    };
    return [...place(enemies), ...place(heroes)];
  }, [enemies, heroes, floor, showEnemyStats]);

  const npcsInScene = useMemo(() => {
    const list = (encounter.npcs ?? []).map(findNpc).filter((n): n is NpcEntry => !!n);
    const slots = npcFormation(list.length, floor);
    return list.map((npc, i) => ({ npc, slot: slots[i]! }));
  }, [encounter.npcs, floor]);

  const portraitId = encounter.portraitNpcId ?? null;
  const togglePortrait = (npcId: string) =>
    dispatch({ type: 'encounter/setPortrait', encounterId: encounter.id, npcId: portraitId === npcId ? null : npcId });

  const style = background ? ({ '--stage-bg': `url("${background.url}")` } as CSSProperties) : undefined;

  return (
    <div className={styles.viewport}>
      <div className={styles.frame} style={{ '--rows': Math.max(1, heroes.length, Math.ceil(enemies.length / 2)) } as CSSProperties}>
        <section
          ref={stageRef}
          className={styles.stage}
          style={style}
          data-custom-bg={!!background || undefined}
          aria-label={encounter.name}
        >
          <header className={styles.banner}>
            <span>{encounter.name}</span>
            <span className={styles.round}>Rodada {encounter.round}</span>
          </header>

          {background && <SceneEffects lights={background.lights} mists={background.mists} />}

          {npcsInScene.map(({ npc, slot }) => (
            <div key={`npc-${npc.id}`} className={styles.slot} style={slotStyle(slot)}>
              {gmView ? (
                <button
                  type="button"
                  className={styles.npc}
                  data-active={portraitId === npc.id || undefined}
                  onClick={() => togglePortrait(npc.id)}
                  title={portraitId === npc.id ? 'Fechar retrato' : 'Mostrar retrato no telão'}
                >
                  <NpcFigure npc={npc} />
                </button>
              ) : (
                <NpcFigure npc={npc} />
              )}
            </div>
          ))}

          {placed.map(({ combatant: c, slot }) => (
            <div key={c.id} className={styles.slot} style={slotStyle(slot)}>
              <BattleUnit combatant={c} gmView={gmView} selected={selectedId === c.id} onSelect={onSelect} />
            </div>
          ))}

          <div className={styles.labels}>
            {npcsInScene.map(({ npc, slot }) => (
              <div key={`npc-${npc.id}`} className={styles.labelSlot} style={labelStyle(slot)}>
                <span className={styles.npcName}>{npc.label}</span>
              </div>
            ))}
            {placed.map(({ combatant: c, slot }) => (
              <div key={c.id} className={styles.labelSlot} style={labelStyle(slot)}>
                {/* Heróis já têm PV/PM/PI na janela de baixo; sob os pés fica só o nome. */}
                <UnitLabel combatant={c} showHp={c.side === 'enemy' && showEnemyStats} gmView={gmView} />
              </div>
            ))}
          </div>

          <Portrait npcId={portraitId} onClose={gmView ? () => togglePortrait(portraitId!) : undefined} />
        </section>

        <BattlePanel ref={panelRef} heroes={heroes} enemies={enemies} />
      </div>
    </div>
  );
});
