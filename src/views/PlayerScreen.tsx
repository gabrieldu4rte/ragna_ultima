import { useActiveEncounter } from '../store/appStore';
import { BattleStage } from '../components/battle/BattleStage';
import styles from './PlayerScreen.module.css';

const toggleFullscreen = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();

/** Telão dos jogadores: somente leitura, sincronizado com a janela do mestre. */
export function PlayerScreen() {
  const encounter = useActiveEncounter();
  return (
    <div className={styles.screen}>
      {encounter ? <BattleStage encounter={encounter} /> : <p className={styles.waiting}>Aguardando o mestre…</p>}
      <button type="button" className={styles.fullscreen} onClick={toggleFullscreen} title="Tela cheia (F11)">
        ⛶
      </button>
    </div>
  );
}
