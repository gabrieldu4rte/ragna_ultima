import { useEffect, useState } from 'react';
import { isIdbRef, resolveImageUrl } from '../lib/imageStore';

/** Resolve `idb:` refs para object URLs; URLs comuns passam direto, sem estado assíncrono. */
export function useImageUrl(src: string | null | undefined): string | null {
  const [resolved, setResolved] = useState<{ src: string; url: string | null } | null>(null);
  const needsResolve = !!src && isIdbRef(src);

  useEffect(() => {
    if (!src || !needsResolve) return;
    let cancelled = false;
    resolveImageUrl(src).then((url) => {
      if (!cancelled) setResolved({ src, url });
    });
    return () => {
      cancelled = true;
    };
  }, [src, needsResolve]);

  if (!src) return null;
  if (!needsResolve) return src;
  return resolved?.src === src ? resolved.url : null;
}
