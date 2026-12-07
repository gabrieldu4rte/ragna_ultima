import { memo, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import type { AvatarConfig } from '../domain/types';
import { onTick } from '../lib/ticker';
import { findBody, findHeadUrl } from './catalog';
import { useBodySheet, useHeadSheet } from './sheet';
import { ATTACK_FPS, HEAD_DEAD_COL, HEAD_FRONT_COL, READY_FPS, resolveHeadFrames, type Pose } from './poses';
import type { Frame } from './segment';
import styles from './AvatarCanvas.module.css';

/** Área de desenho em pixels da folha (antes da escala). */
const WIDTH = 128;
const HEIGHT = 104;
const GROUND = HEIGHT - 4;
/** Quanto a cabeça sobrepõe a gola do corpo. */
const NECK_OVERLAP = 6;
/** No KO, posição do pescoço dentro da cabeça deitada (frações da largura/altura). */
const DEAD_NECK_X = 0.3;
const DEAD_NECK_Y = 0.75;

interface AvatarCanvasProps {
  avatar: AvatarConfig;
  pose?: Pose;
  mirror?: boolean;
  /** Sobrescreve a escala do avatar (ex.: miniaturas). */
  scale?: number;
  /** Congela no primeiro quadro (miniaturas). */
  still?: boolean;
}

/** Compõe corpo + cabeça em um canvas; a pose de batalha fica em loop, o ataque toca uma vez. */
export const AvatarCanvas = memo(function AvatarCanvas({ avatar, pose = 'idle', mirror = false, scale, still = false }: AvatarCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bodyPart = findBody(avatar.bodyId);
  const body = useBodySheet(bodyPart?.url, bodyPart?.name ?? '');
  const head = useHeadSheet(findHeadUrl(avatar.headFamily, avatar.hairColor));
  const headFrames = useMemo(() => (head ? resolveHeadFrames(head.rows, avatar.hairStyle) : null), [head, avatar.hairStyle]);
  const rig = body?.rig ?? null;
  const { headOffsetX, headOffsetY } = avatar;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || !body || !rig) return;

    const blit = (sheet: { image: HTMLImageElement }, f: Frame, dx: number, dy: number, mirrored = false) => {
      const x = Math.round(dx);
      const y = Math.round(dy);
      if (!mirrored) return ctx.drawImage(sheet.image, f.x, f.y, f.w, f.h, x, y, f.w, f.h);
      ctx.save();
      ctx.translate(x + f.w, y);
      ctx.scale(-1, 1);
      ctx.drawImage(sheet.image, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      ctx.restore();
    };

    const draw = (frame: Frame) => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      const bx = WIDTH / 2 - frame.w / 2;
      const by = GROUND - frame.h;
      const mirrored = rig.flipped.has(frame);
      blit(body, frame, bx, by, mirrored);
      if (!head || !headFrames) return;

      const neck = rig.neck.get(frame) ?? frame.top;
      const localX = mirrored ? frame.w - (neck.x - frame.x) : neck.x - frame.x;
      const upright = pose !== 'dead';
      const nx = bx + localX + headOffsetX + (upright ? rig.neckOffset.x : 0);
      const ny = by + (neck.y - frame.y) + headOffsetY + (upright ? rig.neckOffset.y : 0);
      if (pose === 'dead') {
        // Corpo deitado com a cabeça para a direita: o pescoço da cabeça deitada fica no toco do corpo.
        const hf = headFrames.dead;
        const a = head.align.get(`${avatar.hairStyle}:${HEAD_DEAD_COL}`) ?? { dx: 0, dy: 0 };
        blit(head, hf, nx - hf.w * DEAD_NECK_X - a.dx, ny - hf.h * DEAD_NECK_Y - a.dy);
        return;
      }
      const hf = headFrames.front;
      const a = head.align.get(`${avatar.hairStyle}:${HEAD_FRONT_COL}`) ?? { dx: 0, dy: 0 };
      blit(head, hf, nx - hf.w / 2 - a.dx, ny - hf.h + NECK_OVERLAP - a.dy);
    };

    const sequence =
      pose === 'attack' ? { frames: rig.attack, fps: ATTACK_FPS, loop: false }
      : pose === 'hurt' ? { frames: [rig.hurt], fps: 1, loop: false }
      : pose === 'dead' ? { frames: [rig.dead], fps: 1, loop: false }
      : { frames: rig.ready, fps: READY_FPS, loop: true }; // pose de batalha (também na magia, com aura)

    if (still || sequence.frames.length === 1) {
      draw(sequence.frames[0]!);
      return;
    }
    const start = performance.now();
    let current = -1;
    return onTick((now) => {
      const step = Math.floor(((now - start) / 1000) * sequence.fps);
      const index = sequence.loop ? step % sequence.frames.length : Math.min(step, sequence.frames.length - 1);
      if (index !== current) draw(sequence.frames[(current = index)]!);
    });
  }, [body, rig, head, headFrames, pose, still, headOffsetX, headOffsetY, avatar.hairStyle]);

  const style = { '--avatar-scale': scale ?? avatar.scale, '--avatar-w': WIDTH, '--avatar-h': HEIGHT } as CSSProperties;

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      className={styles.canvas}
      data-mirror={mirror || undefined}
      data-loading={!rig || undefined}
      style={style}
      role="img"
    />
  );
});
