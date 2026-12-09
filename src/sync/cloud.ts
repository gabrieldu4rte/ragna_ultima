import type { SupabaseClient } from '@supabase/supabase-js';
import type { Encounter } from '../domain/types';

/**
 * Sincronização entre aparelhos pelo Supabase: o mestre grava o encontro ativo na linha da sala
 * (tabela `rooms`) e o telão recebe cada mudança em tempo real. Sem as variáveis de ambiente,
 * o app segue só com a sincronização entre abas do mesmo navegador.
 */
const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloudEnabled = Boolean(URL && KEY);

/** O que o telão precisa: só o encontro ativo (sprites e cenários já vêm no deploy). */
export interface RoomState {
  encounter: Encounter | null;
}

export type CloudStatus = 'connecting' | 'online' | 'offline';

let clientPromise: Promise<SupabaseClient> | null = null;

/** O cliente só é baixado quando a nuvem é usada de fato. */
const getClient = () =>
  (clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(URL!, KEY!, { auth: { persistSession: false, autoRefreshToken: false } }),
  ));

/** Grava o estado da sala (cria a linha se ainda não existir). */
export async function publishRoom(roomId: string, state: RoomState): Promise<void> {
  const client = await getClient();
  const { error } = await client.from('rooms').upsert({ id: roomId, state, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/**
 * Escuta a sala: entrega o estado atual e cada mudança. Ao (re)conectar e ao voltar para a aba,
 * busca o estado de novo, para não perder nada que mudou enquanto estava desconectado.
 */
export function watchRoom(roomId: string, onState: (state: RoomState | null) => void, onStatus: (status: CloudStatus) => void): () => void {
  let closed = false;
  let cleanup = () => {};
  onStatus('connecting');

  void getClient().then((client) => {
    if (closed) return;

    const fetchNow = async () => {
      const { data, error } = await client.from('rooms').select('state').eq('id', roomId).maybeSingle();
      if (closed) return;
      if (error) return onStatus('offline');
      onState((data?.state as RoomState | undefined) ?? null);
    };

    const channel = client
      .channel(`room:${roomId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` }, (payload) => {
        const row = payload.new as { state?: RoomState } | undefined;
        if (row?.state) onState(row.state);
      })
      .subscribe((status) => {
        if (closed) return;
        if (status === 'SUBSCRIBED') {
          onStatus('online');
          void fetchNow();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          onStatus('offline');
        }
      });

    const refresh = () => {
      if (document.visibilityState === 'visible') void fetchNow();
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);

    cleanup = () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
      void client.removeChannel(channel);
    };
  });

  return () => {
    closed = true;
    cleanup();
  };
}
