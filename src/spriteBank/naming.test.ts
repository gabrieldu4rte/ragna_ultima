import { describe, expect, it } from 'vitest';
import { nameFromFile, stripExtension } from './naming';

describe('nameFromFile', () => {
  it('converte nomes de arquivo em nomes legíveis', () => {
    expect(nameFromFile('lord_knight.png')).toBe('Lord Knight');
    expect(nameFromFile('orc-warrior.gif')).toBe('Orc Warrior');
    expect(nameFromFile('poring.png')).toBe('Poring');
    expect(nameFromFile('mestre__das--sombras.webp')).toBe('Mestre Das Sombras');
  });

  it('remove apenas a extensão final', () => {
    expect(stripExtension('/sprite-bank/monsters/poring.idle.png')).toBe('/sprite-bank/monsters/poring.idle');
  });
});
