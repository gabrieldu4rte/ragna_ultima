import { useState } from 'react';
import type { BankEntry } from '../../spriteBank/types';
import { removeLocalEntry, updateLocalEntry } from '../../spriteBank/localBank';
import { spriteFromEntry } from '../../spriteBank/resolve';
import { dispatch } from '../../store/appStore';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { createBlankTemplate } from '../gm/TemplateEditor';
import { SpriteBankBrowser } from './SpriteBankBrowser';
import { ImportDropzone } from './ImportDropzone';

/** Gerencia o banco: importa sprites e cria fichas a partir deles com um clique. */
export function SpriteBankManager({ onClose }: { onClose: () => void }) {
  const [feedback, setFeedback] = useState<string | null>(null);

  const createTemplate = async (entry: BankEntry) => {
    try {
      const side = entry.category === 'class' ? 'hero' : 'enemy';
      const sprite = await spriteFromEntry(entry);
      dispatch({ type: 'template/upsert', template: { ...createBlankTemplate(side), name: entry.name, sprite } });
      setFeedback(`Ficha "${entry.name}" criada na biblioteca.`);
    } catch {
      setFeedback(`Não foi possível carregar "${entry.name}".`);
    }
  };

  const rename = (entry: BankEntry) => {
    const name = prompt('Nome do sprite:', entry.name)?.trim();
    if (name) void updateLocalEntry({ ...entry, name });
  };

  const remove = (entry: BankEntry) => {
    if (confirm(`Remover "${entry.name}" do banco? Fichas que já usam este sprite continuam funcionando.`)) {
      void removeLocalEntry(entry);
    }
  };

  return (
    <Modal title="Banco de sprites" onClose={onClose} wide>
      <SpriteBankBrowser
        toolbar={feedback && <small style={{ color: 'var(--success)' }}>{feedback}</small>}
        renderActions={(entry) => (
          <>
            <Button size="sm" variant="primary" onClick={() => void createTemplate(entry)} title="Criar ficha na biblioteca">
              + Ficha
            </Button>
            {entry.origin === 'local' && (
              <>
                <Button size="sm" variant="ghost" onClick={() => rename(entry)} title="Renomear">
                  ✎
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remove(entry)} title="Remover do banco">
                  🗑
                </Button>
              </>
            )}
          </>
        )}
      />
      <div style={{ marginTop: 12 }}>
        <ImportDropzone />
      </div>
    </Modal>
  );
}
