import { memo, useState } from 'react';
import type { CombatantTemplate, Side } from '../../domain/types';
import { createId } from '../../lib/id';
import { dispatch, useAppStore } from '../../store/appStore';
import { Button } from '../ui/Button';
import { TemplateEditor, createBlankTemplate } from './TemplateEditor';
import styles from './Panels.module.css';

const SECTIONS: ReadonlyArray<{ side: Side; title: string }> = [
  { side: 'hero', title: 'Heróis' },
  { side: 'enemy', title: 'Bestiário' },
];

export const LibraryPanel = memo(function LibraryPanel({ encounterId }: { encounterId: string | null }) {
  const library = useAppStore((s) => s.library);
  const [editing, setEditing] = useState<CombatantTemplate | null>(null);

  const addToEncounter = (templateId: string) => {
    if (encounterId) dispatch({ type: 'combatant/addFromTemplate', encounterId, templateId, id: createId() });
  };

  const remove = (t: CombatantTemplate) => {
    if (confirm(`Remover "${t.name}" da biblioteca? Instâncias já em encontros são mantidas.`)) {
      dispatch({ type: 'template/remove', templateId: t.id });
    }
  };

  return (
    <>
      {SECTIONS.map(({ side, title }) => (
        <section key={side} className={styles.panel}>
          <header className={styles.panelHeader}>
            <h2>{title}</h2>
            <Button size="sm" onClick={() => setEditing(createBlankTemplate(side))}>
              + Nova ficha
            </Button>
          </header>
          <ul className={styles.list}>
            {library
              .filter((t) => t.side === side)
              .map((t) => (
                <li key={t.id} className={styles.item}>
                  <span className={styles.swatch} style={{ background: t.color }} aria-hidden="true" />
                  <span className={styles.itemName} title={t.name}>
                    {t.name}
                    <small>
                      Nv {t.level} · PV {t.maxHp}
                      {t.sprite ? ' · 🎞' : ''}
                    </small>
                  </span>
                  <Button size="sm" variant="primary" disabled={!encounterId} onClick={() => addToEncounter(t.id)} title="Adicionar ao encontro">
                    +
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(t)} title="Editar ficha">
                    ✎
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(t)} title="Remover ficha">
                    🗑
                  </Button>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {editing && <TemplateEditor initial={editing} onClose={() => setEditing(null)} />}
    </>
  );
});
