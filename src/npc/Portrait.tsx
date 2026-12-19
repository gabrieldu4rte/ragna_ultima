import { useEffect, useState, type CSSProperties } from 'react';
import { findNpc } from './catalog';
import styles from './Npc.module.css';

const EXIT_MS = 350;

/** Mantém o retrato montado durante a animação de saída. */
function usePresence(id: string | null) {
  const [shown, setShown] = useState(id);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (id) {
      setShown(id);
      setLeaving(false);
      return;
    }
    setLeaving(true);
    const timer = setTimeout(() => {
      setShown(null);
      setLeaving(false);
    }, EXIT_MS);
    return () => clearTimeout(timer);
  }, [id]);
  return { shown, leaving };
}

interface PortraitProps {
  npcId: string | null;
  /** Painel do mestre: clicar no retrato fecha. */
  onClose?: () => void;
}

/** Retrato do NPC no estilo das janelas de diálogo dos jogos, sem a caixa de texto. */
export function Portrait({ npcId, onClose }: PortraitProps) {
  const { shown, leaving } = usePresence(npcId);
  const npc = findNpc(shown);
  if (!npc?.portraitUrl) return null;
  return (
    <div className={styles.portraitLayer} data-leaving={leaving || undefined}>
      <div className={styles.shade} />
      <img
        key={npc.id}
        className={styles.portrait}
        src={npc.portraitUrl}
        style={{ '--portrait-scale': npc.portraitScale } as CSSProperties}
        alt={`Retrato de ${npc.label}`}
        draggable={false}
        onClick={onClose}
        data-clickable={onClose ? true : undefined}
        title={onClose ? 'Fechar retrato' : undefined}
      />
    </div>
  );
}
