import { useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import type { BankCategory, BankEntry } from '../../spriteBank/types';
import { CATEGORY_LABEL } from '../../spriteBank/types';
import { useSpriteBank } from '../../spriteBank/useSpriteBank';
import { BankThumb } from './BankThumb';
import { Button } from '../ui/Button';
import styles from './Bank.module.css';

const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

interface SpriteBankBrowserProps {
  initialCategory?: BankCategory;
  /** Ações exibidas sob cada miniatura. */
  renderActions: (entry: BankEntry) => ReactNode;
  /** Conteúdo extra no topo (ex.: importação). */
  toolbar?: ReactNode;
}

/** Grade pesquisável do banco de sprites, separada por classes e monstros. */
export function SpriteBankBrowser({ initialCategory = 'monster', renderActions, toolbar }: SpriteBankBrowserProps) {
  const bank = useSpriteBank();
  const [category, setCategory] = useState<BankCategory>(initialCategory);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const counts = useMemo(
    () => ({ class: bank.filter((e) => e.category === 'class').length, monster: bank.filter((e) => e.category === 'monster').length }),
    [bank],
  );

  const visible = useMemo(() => {
    const q = normalize(deferredQuery.trim());
    return bank.filter((e) => e.category === category && (!q || normalize(e.name).includes(q)));
  }, [bank, category, deferredQuery]);

  return (
    <div className={styles.browser}>
      <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist">
          {(Object.keys(CATEGORY_LABEL) as BankCategory[]).map((c) => (
            <Button key={c} size="sm" role="tab" aria-selected={c === category} active={c === category} onClick={() => setCategory(c)}>
              {CATEGORY_LABEL[c]} ({counts[c]})
            </Button>
          ))}
        </div>
        <input type="search" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} className={styles.search} aria-label="Buscar no banco" />
        {toolbar}
      </div>

      {visible.length === 0 ? (
        <p className={styles.empty}>
          {bank.length === 0
            ? 'O banco está vazio. Importe imagens aqui ou coloque arquivos em sprite-bank/classes e sprite-bank/monsters.'
            : 'Nada encontrado.'}
        </p>
      ) : (
        <ul className={styles.grid}>
          {visible.map((entry) => (
            <li key={entry.id} className={styles.card}>
              <BankThumb entry={entry} />
              <span className={styles.cardName} title={entry.name}>
                {entry.name}
              </span>
              <span className={styles.origin}>{entry.origin === 'bundled' ? 'projeto' : 'local'}</span>
              <div className={styles.cardActions}>{renderActions(entry)}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
