import { useEffect, useState } from 'react';
import type { Encounter } from '../domain/types';
import { watchRoom, type CloudStatus } from './cloud';

/** Encontro da sala na nuvem; `undefined` enquanto a sala ainda não respondeu. */
export function useRoomEncounter(roomId: string): { encounter: Encounter | null | undefined; status: CloudStatus } {
  const [encounter, setEncounter] = useState<Encounter | null | undefined>(undefined);
  const [status, setStatus] = useState<CloudStatus>('connecting');

  useEffect(() => {
    setEncounter(undefined);
    return watchRoom(roomId, (s) => setEncounter(s?.encounter ?? null), setStatus);
  }, [roomId]);

  return { encounter, status };
}
