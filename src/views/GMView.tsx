import { useCallback, useEffect, useRef } from 'react';
import { dispatch, useActiveEncounter } from '../store/appStore';
import { BattleStage } from '../components/battle/BattleStage';
import { EncounterList } from '../components/gm/EncounterList';
import { LibraryPanel } from '../components/gm/LibraryPanel';
import { EncounterControls } from '../components/gm/EncounterControls';
import { CombatantControls } from '../components/gm/CombatantControls';
import { Roster } from '../components/gm/Roster';
import { Button } from '../components/ui/Button';
import { RoomPanel } from '../components/gm/RoomPanel';
import { NpcPanel } from '../components/gm/NpcPanel';
import { cloudEnabled } from '../sync/cloud';
import { playerScreenUrl, useRoomPublisher } from '../sync/publisher';
import panels from '../components/gm/Panels.module.css';
import styles from './GMView.module.css';

/** Com a nuvem, a janela do telão já entra na sala; sem ela, sincroniza pelo navegador. */
const openPlayerScreen = (roomId: string) =>
  window.open(roomId ? playerScreenUrl(roomId) : `${location.pathname}#/telao`, 'ragna-ultima-telao', 'popup,width=1280,height=720');

export function GMView() {
  const encounter = useActiveEncounter();
  const { roomId } = useRoomPublisher();
  // A seleção fica no encontro: a janela de status (também no telão) marca quem está selecionado.
  const selectedId = encounter?.selectedId ?? null;
  const encounterId = encounter?.id;
  const handleSelect = useCallback(
    (id: string) => {
      if (encounterId) dispatch({ type: 'encounter/select', encounterId, combatantId: selectedId === id ? null : id });
    },
    [encounterId, selectedId],
  );
  const selected = encounter?.combatants.find((c) => c.id === selectedId);
  const selectedRef = useRef<HTMLElement>(null);

  // Os controles do combatente ficam no topo do inspetor: ao selecionar uma unidade, rola até eles
  // (no celular, a rolagem para logo abaixo da cena fixa).
  useEffect(() => {
    if (!selectedId) return;
    const block = matchMedia('(max-width: 900px)').matches ? 'start' : 'nearest';
    selectedRef.current?.scrollIntoView({ behavior: 'smooth', block });
  }, [selectedId]);

  return (
    <div className={styles.layout}>
      <header className={styles.topbar}>
        <h1 className={styles.title}>
          Ragna <span>Ultima</span>
        </h1>
        <div className={styles.topActions}>
          <Button variant="primary" onClick={() => openPlayerScreen(roomId)}>
            Abrir telão dos jogadores ↗
          </Button>
        </div>
      </header>

      <aside className={styles.sidebar}>
        <EncounterList />
        {encounter && <NpcPanel encounter={encounter} />}
        <LibraryPanel encounterId={encounter?.id ?? null} />
      </aside>

      <main className={styles.main}>
        {encounter ? (
          <div className={styles.stageFrame}>
            <BattleStage encounter={encounter} gmView selectedId={selectedId} onSelect={handleSelect} />
          </div>
        ) : (
          <p className={styles.empty}>Crie um encontro para começar.</p>
        )}
      </main>

      <aside className={styles.inspector}>
        {cloudEnabled && <RoomPanel />}
        {encounter && (
          <>
            <EncounterControls encounter={encounter} />
            <section className={panels.panel}>
              <h2>Combatentes</h2>
              <Roster combatants={encounter.combatants} selectedId={selectedId} onSelect={handleSelect} />
            </section>
            {selected && (
              <section ref={selectedRef} className={`${panels.panel} ${styles.selectedPanel}`}>
                <CombatantControls encounterId={encounter.id} combatant={selected} />
              </section>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
