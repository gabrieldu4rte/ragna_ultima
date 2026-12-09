import { useState, type FormEvent } from 'react';
import type { Encounter } from '../../domain/types';
import { backgrounds } from '../../scene/backgrounds';
import { createId } from '../../lib/id';
import { dispatch } from '../../store/appStore';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import form from './TemplateEditor.module.css';
import styles from './EncounterEditor.module.css';

interface EncounterEditorProps {
  /** Sem encontro: cria um novo (e o ativa). */
  encounter?: Encounter;
  suggestedName?: string;
  onClose: () => void;
}

/** Menu único da cena: nome + cenário de /sprite-bank/backgrounds. */
export function EncounterEditor({ encounter, suggestedName = '', onClose }: EncounterEditorProps) {
  const [name, setName] = useState(encounter?.name ?? suggestedName);
  const [background, setBackground] = useState(encounter?.background ?? backgrounds[0]?.id ?? '');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim() || suggestedName || 'Encontro';
    if (encounter) dispatch({ type: 'encounter/update', encounterId: encounter.id, name: trimmed, background });
    else dispatch({ type: 'encounter/create', id: createId(), name: trimmed, background });
    onClose();
  };

  const options = [...backgrounds.map((b) => ({ id: b.id, label: b.label, url: b.url })), { id: '', label: 'Campo padrão', url: '' }];

  return (
    <Modal title={encounter ? `Cena: ${encounter.name}` : 'Nova cena'} onClose={onClose} wide>
      <form className={form.form} onSubmit={handleSubmit}>
        <label>
          Nome da cena
          <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
        </label>

        <fieldset className={styles.picker}>
          <legend>Cenário</legend>
          <ul className={styles.grid} role="radiogroup" aria-label="Cenário">
            {options.map((o) => (
              <li key={o.id || 'default'}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={o.id === background}
                  className={styles.option}
                  data-selected={o.id === background || undefined}
                  onClick={() => setBackground(o.id)}
                >
                  <span className={styles.thumb} data-default={!o.url || undefined} style={o.url ? { backgroundImage: `url("${o.url}")` } : undefined} />
                  <span>{o.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </fieldset>

        <footer className={form.actions}>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            {encounter ? 'Salvar cena' : 'Criar cena'}
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
