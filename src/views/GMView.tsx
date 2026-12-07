import { useCallback, useState } from 'react';
import { useActiveEncounter } from '../store/appStore';
import { BattleStage } from '../components/battle/BattleStage';
import { EncounterList } from '../components/gm/EncounterList';
import { LibraryPanel } from '../components/gm/LibraryPanel';
import { EncounterControls } from '../components/gm/EncounterControls';
import { CombatantControls } from '../components/gm/CombatantControls';
import { Roster } from '../components/gm/Roster';
import { Button } from '../components/ui/Button';
import { SpriteBankManager } from '../components/bank/SpriteBankManager';
import panels from '../components/gm/Panels.module.css';
import styles from './GMView.module.css';

const openPlayerScreen = () => window.open(`${location.pathname}#/telao`, 'fabula-rag-telao', 'popup,width=1280,height=720');

export function GMView() {
  const encounter = useActiveEncounter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const handleSelect = useCallback((id: string) => setSelectedId((current) => (current === id ? null : id)), []);
  const selected = encounter?.combatants.find((c) => c.id === selectedId);

  return (
    <div className={styles.layout}>
      <header className={styles.topbar}>
        <h1 className={styles.title}>
          Fabula <span>Ragnarok</span>
        </h1>
        <div className={styles.topActions}>
          <Button onClick={() => setBankOpen(true)}>Banco de sprites</Button>
          <Button variant="primary" onClick={openPlayerScreen}>
            Abrir telão dos jogadores ↗
          </Button>
        </div>
      </header>

      <aside className={styles.sidebar}>
        <EncounterList />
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
        {encounter && (
          <>
            <EncounterControls encounter={encounter} />
            <section className={panels.panel}>
              <h2>Combatentes</h2>
              <Roster combatants={encounter.combatants} selectedId={selectedId} onSelect={handleSelect} />
            </section>
            {selected && (
              <section className={panels.panel}>
                <CombatantControls encounterId={encounter.id} combatant={selected} />
              </section>
            )}
          </>
        )}
      </aside>

      {bankOpen && <SpriteBankManager onClose={() => setBankOpen(false)} />}
    </div>
  );
}
