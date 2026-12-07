import { useEffect, useId, useState, type ChangeEvent } from 'react';
import type { SpriteConfig } from '../../domain/types';
import type { BankCategory, BankEntry } from '../../spriteBank/types';
import { SpriteBankPicker } from '../bank/SpriteBankPicker';
import { putImage, readImageSize } from '../../lib/imageStore';
import { createId } from '../../lib/id';
import { useImageUrl } from '../../hooks/useImageUrl';
import { Sprite } from '../battle/Sprite';
import { Button } from '../ui/Button';
import styles from './SpriteEditor.module.css';

export const DEFAULT_SPRITE: SpriteConfig = {
  src: '',
  frameWidth: 64,
  frameHeight: 64,
  frameCount: 1,
  fps: 6,
  offsetX: 0,
  offsetY: 0,
  scale: 2,
  flip: false,
};

type NumericKey = Exclude<keyof SpriteConfig, 'src' | 'flip'>;

const NUMERIC_FIELDS: ReadonlyArray<{ key: NumericKey; label: string; min: number; step?: number }> = [
  { key: 'frameWidth', label: 'Largura do quadro', min: 1 },
  { key: 'frameHeight', label: 'Altura do quadro', min: 1 },
  { key: 'frameCount', label: 'Nº de quadros', min: 1 },
  { key: 'fps', label: 'Quadros/seg', min: 0.5, step: 0.5 },
  { key: 'offsetX', label: 'Início X', min: 0 },
  { key: 'offsetY', label: 'Início Y', min: 0 },
  { key: 'scale', label: 'Escala', min: 0.5, step: 0.5 },
];

interface SpriteEditorProps {
  value: SpriteConfig | null;
  onChange: (sprite: SpriteConfig | null) => void;
  /** Categoria aberta por padrão no banco de sprites. */
  bankCategory: BankCategory;
  onPickFromBank?: (entry: BankEntry) => void;
}

/**
 * Editor de sprite sheet: o mestre envia uma imagem (ou informa URL / caminho em /sprites)
 * e define a faixa de quadros da animação, com pré-visualização ao vivo.
 */
export function SpriteEditor({ value, onChange, bankCategory, onPickFromBank }: SpriteEditorProps) {
  const sprite = value ?? DEFAULT_SPRITE;
  const url = useImageUrl(sprite.src);
  const [sheetSize, setSheetSize] = useState<{ width: number; height: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileId = useId();
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    if (!url) {
      setSheetSize(null);
      return;
    }
    let cancelled = false;
    readImageSize(url)
      .then((size) => !cancelled && (setSheetSize(size), setError(null)))
      .catch(() => !cancelled && (setSheetSize(null), setError('Não foi possível carregar a imagem.')));
    return () => {
      cancelled = true;
    };
  }, [url]);

  const update = (patch: Partial<SpriteConfig>) => onChange({ ...sprite, ...patch });

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const src = await putImage(createId(), file);
      const objectUrl = URL.createObjectURL(file);
      const size = await readImageSize(objectUrl).finally(() => URL.revokeObjectURL(objectUrl));
      // Palpite inicial: quadros quadrados com a altura da imagem, em uma única faixa.
      const frame = size.height;
      update({
        src,
        frameWidth: frame,
        frameHeight: frame,
        frameCount: Math.max(1, Math.floor(size.width / frame)),
        offsetX: 0,
        offsetY: 0,
      });
    } catch {
      setError('Falha ao salvar a imagem.');
    }
  };

  const frameRect = {
    left: sprite.offsetX,
    top: sprite.offsetY,
    width: sprite.frameWidth * sprite.frameCount,
    height: sprite.frameHeight,
  };

  return (
    <fieldset className={styles.editor}>
      <legend>Sprite animado</legend>

      <div className={styles.source}>
        <label className={styles.grow}>
          URL ou caminho (ex.: /sprites/poring.png)
          <input
            value={sprite.src.startsWith('idb:') ? '(imagem enviada)' : sprite.src}
            readOnly={sprite.src.startsWith('idb:')}
            placeholder="/sprites/meu-monstro.png"
            onChange={(e) => update({ src: e.target.value.trim() })}
          />
        </label>
        <Button variant="primary" onClick={() => setPickerOpen(true)}>
          Escolher do banco
        </Button>
        <label htmlFor={fileId} className={styles.upload}>
          Enviar imagem
          <input id={fileId} type="file" accept="image/png,image/gif,image/webp" className="sr-only" onChange={handleFile} />
        </label>
        {value && (
          <Button variant="danger" size="sm" onClick={() => onChange(null)}>
            Remover sprite
          </Button>
        )}
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.grid}>
        {NUMERIC_FIELDS.map(({ key, label, min, step }) => (
          <label key={key}>
            {label}
            <input
              type="number"
              min={min}
              step={step ?? 1}
              value={sprite[key]}
              onChange={(e) => update({ [key]: Math.max(min, Number(e.target.value) || min) })}
            />
          </label>
        ))}
        <label className={styles.check}>
          <input type="checkbox" checked={sprite.flip} onChange={(e) => update({ flip: e.target.checked })} />
          Espelhar
        </label>
      </div>

      {url && (
        <div className={styles.previews}>
          <div className={styles.preview}>
            <span>Animação</span>
            <div className={styles.checker}>
              <Sprite sprite={{ ...sprite, src: url }} />
            </div>
          </div>
          {sheetSize && (
            <div className={styles.preview}>
              <span>
                Folha ({sheetSize.width}×{sheetSize.height}) — faixa usada em amarelo
              </span>
              <div className={styles.sheetScroll}>
                <div className={styles.sheet} style={{ width: sheetSize.width, height: sheetSize.height }}>
                  <img src={url} alt="" draggable={false} />
                  <div className={styles.frameRect} style={frameRect} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      {pickerOpen && (
        <SpriteBankPicker
          initialCategory={bankCategory}
          onClose={() => setPickerOpen(false)}
          onPick={(picked, entry) => {
            onChange(picked);
            onPickFromBank?.(entry);
          }}
        />
      )}
    </fieldset>
  );
}
