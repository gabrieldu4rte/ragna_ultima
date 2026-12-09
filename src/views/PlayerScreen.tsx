import { useActiveEncounter } from '../store/appStore';
import { BattleStage } from '../components/battle/BattleStage';
import styles from './PlayerScreen.module.css';

// Safari (iPad) ainda usa os nomes com prefixo em algumas versões.
type WebkitDocument = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
type WebkitElement = HTMLElement & { webkitRequestFullscreen?: () => void };

const toggleFullscreen = () => {
  const doc = document as WebkitDocument;
  const root = document.documentElement as WebkitElement;
  if (doc.fullscreenElement ?? doc.webkitFullscreenElement) {
    if (doc.exitFullscreen) void doc.exitFullscreen();
    else doc.webkitExitFullscreen?.();
  } else if (root.requestFullscreen) {
    void root.requestFullscreen().catch(() => undefined);
  } else {
    root.webkitRequestFullscreen?.();
  }
};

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
