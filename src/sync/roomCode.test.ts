import { describe, expect, it } from 'vitest';
import { createRoomCode, normalizeRoomCode } from './roomCode';

describe('código de sala', () => {
  it('gera XXXX-XXXX sem caracteres ambíguos', () => {
    for (let i = 0; i < 50; i++) expect(createRoomCode()).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
  });

  it('normaliza o que foi digitado', () => {
    expect(normalizeRoomCode(' k7q2 m9xp ')).toBe('K7Q2-M9XP');
    expect(normalizeRoomCode('K7Q2-M9XP')).toBe('K7Q2-M9XP');
    expect(normalizeRoomCode('K7Q2')).toBeNull();
  });
});
