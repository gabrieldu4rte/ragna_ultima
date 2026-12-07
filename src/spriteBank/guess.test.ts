import { describe, expect, it } from 'vitest';
import { guessSpriteConfig } from './guess';

describe('guessSpriteConfig', () => {
  it('detecta faixa horizontal de quadros quadrados', () => {
    expect(guessSpriteConfig('/a.png', { width: 400, height: 100 })).toMatchObject({ frameWidth: 100, frameHeight: 100, frameCount: 4 });
  });

  it('trata GIF como quadro único animado pelo navegador', () => {
    expect(guessSpriteConfig('/a.gif', { width: 400, height: 100 })).toMatchObject({ frameWidth: 400, frameCount: 1 });
  });

  it('respeita ajustes do banco', () => {
    expect(guessSpriteConfig('/a.png', { width: 400, height: 100 }, { frameWidth: 50, frameHeight: 80 })).toMatchObject({ frameWidth: 50, frameHeight: 80, frameCount: 8 });
  });
});
