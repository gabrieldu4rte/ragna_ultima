import { useState, type FormEvent } from 'react';
import type { CombatantTemplate, Rank, Side } from '../../domain/types';
import { RANK_LABEL } from '../../domain/rules';
import { createId } from '../../lib/id';
import { dispatch } from '../../store/appStore';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { SpriteEditor } from './SpriteEditor';
import { AvatarEditor } from './AvatarEditor';
import { createDefaultAvatar, hasAvatarParts } from '../../avatar/catalog';
import styles from './TemplateEditor.module.css';

export const createBlankTemplate = (side: Side): CombatantTemplate => ({
  id: createId(),
  name: side === 'hero' ? 'Novo herói' : 'Novo monstro',
  side,
  level: 5,
  maxHp: side === 'hero' ? 50 : 30,
  maxMp: side === 'hero' ? 50 : 10,
  maxIp: side === 'hero' ? 6 : 0,
  rank: 'soldier',
  avatar: side === 'hero' ? createDefaultAvatar() : null,
  sprite: null,
  color: side === 'hero' ? '#3a8fd1' : '#d9452b',
});

interface TemplateEditorProps {
  initial: CombatantTemplate;
  onClose: () => void;
}

export function TemplateEditor({ initial, onClose }: TemplateEditorProps) {
  const [draft, setDraft] = useState(initial);
  const avatarAvailable = hasAvatarParts();
  const appearance = draft.avatar ? 'avatar' : 'sprite';
  const set = <K extends keyof CombatantTemplate>(key: K, value: CombatantTemplate[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));
  const setNumber = (key: 'level' | 'maxHp' | 'maxMp' | 'maxIp', raw: string) =>
    set(key, Math.max(0, Math.floor(Number(raw) || 0)));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    dispatch({ type: 'template/upsert', template: { ...draft, name: draft.name.trim() || initial.name } });
    onClose();
  };

  return (
    <Modal title={initial.name ? `Ficha: ${initial.name}` : 'Nova ficha'} onClose={onClose}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.row}>
          <label className={styles.wide}>
            Nome
            <input value={draft.name} onChange={(e) => set('name', e.target.value)} required autoFocus />
          </label>
          <label>
            Lado
            <select value={draft.side} onChange={(e) => set('side', e.target.value as Side)}>
              <option value="hero">Herói</option>
              <option value="enemy">Inimigo</option>
            </select>
          </label>
          <label>
            Rank
            <select value={draft.rank} onChange={(e) => set('rank', e.target.value as Rank)}>
              {Object.entries(RANK_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className={styles.row}>
          <label>
            Nível
            <input type="number" min={0} value={draft.level} onChange={(e) => setNumber('level', e.target.value)} />
          </label>
          <label>
            PV máx.
            <input type="number" min={1} value={draft.maxHp} onChange={(e) => setNumber('maxHp', e.target.value)} />
          </label>
          <label>
            PM máx.
            <input type="number" min={0} value={draft.maxMp} onChange={(e) => setNumber('maxMp', e.target.value)} />
          </label>
          <label>
            PI máx.
            <input type="number" min={0} value={draft.maxIp} onChange={(e) => setNumber('maxIp', e.target.value)} />
          </label>
          <label>
            Cor do marcador
            <input type="color" value={draft.color} onChange={(e) => set('color', e.target.value)} />
          </label>
        </div>

        {avatarAvailable && (
          <div className={styles.modes} role="radiogroup" aria-label="Aparência">
            <Button size="sm" active={appearance === 'avatar'} onClick={() => !draft.avatar && set('avatar', createDefaultAvatar())}>
              Personagem (classe + cabelo)
            </Button>
            <Button size="sm" active={appearance === 'sprite'} onClick={() => set('avatar', null)}>
              Sprite / imagem
            </Button>
          </div>
        )}

        {draft.avatar ? (
          <AvatarEditor value={draft.avatar} onChange={(avatar) => set('avatar', avatar)} />
        ) : (
          <SpriteEditor
            value={draft.sprite}
            onChange={(sprite) => set('sprite', sprite)}
            bankCategory={draft.side === 'hero' ? 'class' : 'monster'}
            onPickFromBank={(entry) =>
              // Ficha ainda com nome padrão herda o nome do sprite escolhido.
              setDraft((d) => (d.name === createBlankTemplate(d.side).name ? { ...d, name: entry.name } : d))
            }
          />
        )}

        <footer className={styles.actions}>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary">
            Salvar ficha
          </Button>
        </footer>
      </form>
    </Modal>
  );
}
