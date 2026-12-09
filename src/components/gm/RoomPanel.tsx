import { useState } from 'react';
import { newRoom, playerScreenUrl, useRoomPublisher } from '../../sync/publisher';
import { Button } from '../ui/Button';
import panels from './Panels.module.css';
import styles from './RoomPanel.module.css';

const STATUS_LABEL = { online: 'Conectado', connecting: 'Conectando…', offline: 'Sem conexão' } as const;

/** Sala na nuvem: o telão em outro aparelho entra pelo código ou pelo link. */
export function RoomPanel() {
  const { roomId, status } = useRoomPublisher();
  const [copied, setCopied] = useState(false);
  const url = playerScreenUrl(roomId);

  const share = async () => {
    // Celular: menu de compartilhar do sistema (AirDrop, WhatsApp…); computador: copia o link.
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Ragna Ultima — telão', url });
        return;
      } catch (error) {
        if ((error as DOMException).name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const replace = () => {
    if (confirm('Criar uma sala nova? O telão conectado na sala atual para de receber.')) newRoom();
  };

  return (
    <section className={panels.panel}>
      <header className={panels.panelHeader}>
        <h2>Telão</h2>
        <span className={styles.status} data-status={status}>
          {STATUS_LABEL[status]}
        </span>
      </header>
      <p className={styles.code} aria-label={`Código da sala ${roomId}`}>
        {roomId}
      </p>
      <p className={styles.hint}>No tablet, abra o link ou digite o código em {location.host}/#/telao.</p>
      <div className={panels.buttonRow}>
        <Button size="sm" variant="primary" onClick={share}>
          {copied ? 'Link copiado!' : 'Enviar link do telão'}
        </Button>
        <Button size="sm" variant="ghost" onClick={replace}>
          Nova sala
        </Button>
      </div>
    </section>
  );
}
