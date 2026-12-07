import { useMemo } from 'react';
import { bundledEntries } from './bundled';
import { useLocalBank } from './localBank';
import type { BankEntry } from './types';

/** Banco completo: arquivos do projeto + importados neste navegador. */
export function useSpriteBank(): BankEntry[] {
  const local = useLocalBank();
  return useMemo(() => [...bundledEntries, ...local], [local]);
}
