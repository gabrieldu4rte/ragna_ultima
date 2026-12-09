import { useSyncExternalStore } from 'react';
import { GMView } from './views/GMView';
import { PlayerScreen } from './views/PlayerScreen';

const subscribeHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};

/** Roteamento por hash: funciona em hospedagem estática (Vercel) sem rewrites. */
export function App() {
  const hash = useSyncExternalStore(subscribeHash, () => location.hash);
  const [route = '', query = ''] = hash.split('?');
  return route === '#/telao' ? <PlayerScreen query={new URLSearchParams(query)} /> : <GMView />;
}
