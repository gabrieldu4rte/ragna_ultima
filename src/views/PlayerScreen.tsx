import { useEffect, useState, type FormEvent } from 'react';
import { useActiveEncounter } from '../store/appStore';
import { cloudEnabled } from '../sync/cloud';
import { normalizeRoomCode } from '../sync/roomCode';
import { useRoomEncounter } from '../sync/useRoomEncounter';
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

const SCREEN_ROOM_KEY = 'ragna-ultima:telao-sala';

/** Telão dos jogadores: somente leitura. Com a nuvem ligada, espelha a sala do mestre (outro aparelho). */
export function PlayerScreen({ query }: { query: URLSearchParams }) {
  const fromLink = normalizeRoomCode(query.get('sala') ?? '');
  const [roomId, setRoomId] = useState(() => fromLink ?? normalizeRoomCode(localStorage.getItem(SCREEN_ROOM_KEY) ?? ''));

  // O link com ?sala= tem prioridade e fica lembrado (o atalho da Tela de Início abre direto nele).
  useEffect(() => {
    if (fromLink) setRoomId(fromLink);
  }, [fromLink]);
  useEffect(() => {
    if (roomId) localStorage.setItem(SCREEN_ROOM_KEY, roomId);
  }, [roomId]);

  const leave = () => {
    localStorage.removeItem(SCREEN_ROOM_KEY);
    setRoomId(null);
    if (fromLink) location.hash = '#/telao';
  };

  return (
    <div className={styles.screen}>
      {!cloudEnabled ? <LocalStage /> : roomId ? <RoomStage roomId={roomId} onLeave={leave} /> : <JoinRoom onJoin={setRoomId} />}
      <button type="button" className={styles.fullscreen} onClick={toggleFullscreen} title="Tela cheia (F11)">
        ⛶
      </button>
    </div>
  );
}

/** Mesmo navegador do mestre (outra aba/janela): sincroniza pelo armazenamento local. */
function LocalStage() {
  const encounter = useActiveEncounter();
  return encounter ? <BattleStage encounter={encounter} /> : <p className={styles.waiting}>Aguardando o mestre…</p>;
}

function RoomStage({ roomId, onLeave }: { roomId: string; onLeave: () => void }) {
  const { encounter, status } = useRoomEncounter(roomId);
  return (
    <>
      {encounter ? (
        <BattleStage encounter={encounter} />
      ) : (
        <div className={styles.waiting}>
          <p>{encounter === undefined ? 'Conectando…' : 'Aguardando o mestre…'}</p>
          <p className={styles.room}>Sala {roomId}</p>
          <button type="button" className={styles.link} onClick={onLeave}>
            Trocar de sala
          </button>
        </div>
      )}
      {status !== 'online' && encounter && (
        <p className={styles.status} role="status">
          {status === 'connecting' ? 'Conectando…' : 'Sem conexão — tentando de novo…'}
        </p>
      )}
    </>
  );
}

function JoinRoom({ onJoin }: { onJoin: (roomId: string) => void }) {
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const roomId = normalizeRoomCode(code);
    setInvalid(!roomId);
    if (roomId) onJoin(roomId);
  };
  return (
    <form className={styles.join} onSubmit={submit}>
      <h1>
        Ragna <span>Ultima</span>
      </h1>
      <label>
        Código da sala (aparece no painel do mestre)
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="XXXX-XXXX"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          maxLength={12}
          aria-invalid={invalid || undefined}
        />
      </label>
      {invalid && <p className={styles.error}>O código tem 8 letras/números, como K7Q2-M9XP.</p>}
      <button type="submit">Entrar</button>
    </form>
  );
}
