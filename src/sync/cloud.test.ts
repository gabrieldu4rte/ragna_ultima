import { afterEach, describe, expect, it, vi } from 'vitest';

/** Supabase falso: guarda as chamadas e deixa o teste disparar mudanças e status do canal. */
const fake = vi.hoisted(() => {
  const state = {
    upserts: [] as unknown[],
    row: null as unknown,
    onChange: null as ((payload: { new: unknown }) => void) | null,
    onStatus: null as ((status: string) => void) | null,
    filter: '',
  };
  const client = {
    from: () => ({
      upsert: async (value: unknown) => {
        state.upserts.push(value);
        return { error: null };
      },
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.row, error: null }) }) }),
    }),
    channel: () => {
      const channel = {
        on: (_type: string, opts: { filter: string }, cb: (payload: { new: unknown }) => void) => {
          state.filter = opts.filter;
          state.onChange = cb;
          return channel;
        },
        subscribe: (cb: (status: string) => void) => {
          state.onStatus = cb;
          return channel;
        },
      };
      return channel;
    },
    removeChannel: vi.fn(),
  };
  return { state, client };
});

vi.mock('@supabase/supabase-js', () => ({ createClient: () => fake.client }));

const loadCloud = async () => {
  vi.resetModules();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://exemplo.supabase.co');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'chave');
  return import('./cloud');
};

const flush = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('sala na nuvem', () => {
  it('fica desligada sem as variáveis de ambiente', async () => {
    vi.resetModules();
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    expect((await import('./cloud')).cloudEnabled).toBe(false);
  });

  it('o mestre grava o encontro ativo na linha da sala', async () => {
    const { cloudEnabled, publishRoom } = await loadCloud();
    expect(cloudEnabled).toBe(true);
    await publishRoom('K7Q2-M9XP', { encounter: null });
    expect(fake.state.upserts.at(-1)).toMatchObject({ id: 'K7Q2-M9XP', state: { encounter: null } });
  });

  it('o telão recebe o estado ao conectar e a cada mudança', async () => {
    const events = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('document', { ...events, visibilityState: 'visible' });
    vi.stubGlobal('window', events);
    const { watchRoom } = await loadCloud();
    const states: unknown[] = [];
    const statuses: string[] = [];
    fake.state.row = { state: { encounter: { id: 'e1' } } };

    const stop = watchRoom('K7Q2-M9XP', (s) => states.push(s), (s) => statuses.push(s));
    await flush();
    expect(fake.state.filter).toBe('id=eq.K7Q2-M9XP');

    fake.state.onStatus!('SUBSCRIBED');
    await flush();
    expect(statuses).toEqual(['connecting', 'online']);
    expect(states).toEqual([{ encounter: { id: 'e1' } }]);

    fake.state.onChange!({ new: { state: { encounter: { id: 'e2' } } } });
    expect(states.at(-1)).toEqual({ encounter: { id: 'e2' } });

    fake.state.onStatus!('CHANNEL_ERROR');
    expect(statuses.at(-1)).toBe('offline');

    stop();
    expect(fake.client.removeChannel).toHaveBeenCalled();
  });
});
