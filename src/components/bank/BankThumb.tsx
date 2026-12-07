import { memo } from 'react';
import type { BankEntry } from '../../spriteBank/types';
import { useEntryPreview } from '../../spriteBank/useEntryPreview';
import { Sprite } from '../battle/Sprite';
import styles from './Bank.module.css';

const THUMB_BOX = 88;

export const BankThumb = memo(function BankThumb({ entry }: { entry: BankEntry }) {
  const preview = useEntryPreview(entry, THUMB_BOX);
  return (
    <div className={styles.thumb}>
      {preview === 'error' ? <span className={styles.broken}>?</span> : preview && <Sprite sprite={preview} />}
    </div>
  );
});
