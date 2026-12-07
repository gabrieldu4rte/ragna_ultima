import { useState } from 'react';
import type { SpriteConfig } from '../../domain/types';
import type { BankCategory, BankEntry } from '../../spriteBank/types';
import { spriteFromEntry } from '../../spriteBank/resolve';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { SpriteBankBrowser } from './SpriteBankBrowser';
import { ImportDropzone } from './ImportDropzone';

interface SpriteBankPickerProps {
  initialCategory: BankCategory;
  onPick: (sprite: SpriteConfig, entry: BankEntry) => void;
  onClose: () => void;
}

export function SpriteBankPicker({ initialCategory, onPick, onClose }: SpriteBankPickerProps) {
  const [error, setError] = useState<string | null>(null);

  const pick = async (entry: BankEntry) => {
    try {
      onPick(await spriteFromEntry(entry), entry);
      onClose();
    } catch {
      setError(`Não foi possível carregar "${entry.name}".`);
    }
  };

  return (
    <Modal title="Escolher do banco de sprites" onClose={onClose} wide>
      <SpriteBankBrowser
        initialCategory={initialCategory}
        toolbar={error && <small style={{ color: 'var(--danger)' }}>{error}</small>}
        renderActions={(entry) => (
          <Button size="sm" variant="primary" onClick={() => void pick(entry)}>
            Usar
          </Button>
        )}
      />
      <div style={{ marginTop: 12 }}>
        <ImportDropzone />
      </div>
    </Modal>
  );
}
