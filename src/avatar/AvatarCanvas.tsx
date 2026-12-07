import { memo, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import type { AvatarConfig } from '../domain/types';
import { onTick } from '../lib/ticker';
import { findBody, findHeadUrl } from './catalog';
import { useSheet, type Sheet } from './sheet';
import { ATTACK_FPS, resolveBodyAnimations, resolveHeadFrames, type Pose } from './poses';
import type { Frame } from './segment';
import styles from './AvatarCanvas.module.css';

/** Área de desenho em pixels da folha (antes da escala). */
const WIDTH = 128;
const HEIGHT = 104;
const GROUND = HEIGHT - 4;
/** Quanto a cabeça sobrepõe a gola do corpo. */
const NECK_OVERLAP = 6;

interface AvatarCanvasProps {
  avatar: AvatarConfig;
  pose?: Pose;
  mirror?: boolean;
  /** Sobrescreve a escala do avatar (ex.: miniaturas). */
  scale?: number;
}

function drawFrame(ctx: CanvasRenderingContext2D, sheet: Sheet, f: Frame, dx: number, dy: number) {
  ctx.drawImage(sheet.image, f.x, f.y, f.w, f.h, Math.round(dx), Math.round(dy), f.w, f.h);
}

/** Compõe corpo + cabeça em um canvas, animando apenas quando a pose tem vários quadros. */
export const AvatarCanvas = memo(function AvatarCanvas({ avatar, pose = 'idle', mirror = false, scale }: AvatarCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const body = useSheet(findBody(avatar.bodyId)?.url);
  const head = useSheet(findHeadUrl(avatar.headFamily, avatar.hairColor));

  const bodyAnims = useMemo(() => (body ? resolveBodyAnimations(body.rows) : null), [body]);
  const headFrames = useMemo(() => (head ? resolveHeadFrames(head.rows, avatar.hairStyle) : null), [head, avatar.hairStyle]);

  const { headOffsetX, headOffsetY } = avatar;

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx || !body || !bodyAnims) return;

    const frames =
      pose === 'attack' ? bodyAnims.attack
      : pose === 'cast' ? [bodyAnims.attack[0]!]
      : pose === 'hurt' ? [bodyAnims.hurt]
      : pose === 'dead' ? [bodyAnims.dead]
      : [bodyAnims.idle];

    const draw = (frame: Frame) => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      const bx = WIDTH / 2 - frame.w / 2;
      const by = GROUND - frame.h;
      drawFrame(ctx, body, frame, bx, by);
      if (!head || !headFrames) return;
      if (pose === 'dead') {
        const hf = headFrames.dead;
        drawFrame(ctx, head, hf, bx + (frame.side.x - frame.x) - NECK_OVERLAP + headOffsetX, by + (frame.side.y - frame.y) - hf.h / 2 + headOffsetY);
      } else {
        const hf = headFrames.front;
        drawFrame(ctx, head, hf, bx + (frame.top.x - frame.x) - hf.w / 2 + headOffsetX, by - hf.h + NECK_OVERLAP + headOffsetY);
      }
    };

    if (frames.length === 1) {
      draw(frames[0]!);
      return;
    }
    const start = performance.now();
    let current = -1;
    return onTick((now) => {
      const index = Math.min(frames.length - 1, Math.floor(((now - start) / 1000) * ATTACK_FPS));
      if (index !== current) draw(frames[(current = index)]!);
    });
  }, [body, head, bodyAnims, headFrames, pose, headOffsetX, headOffsetY]);

  const style = { '--avatar-scale': scale ?? avatar.scale, '--avatar-w': WIDTH, '--avatar-h': HEIGHT } as CSSProperties;

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      className={styles.canvas}
      data-mirror={mirror || undefined}
      data-loading={!bodyAnims || undefined}
      style={style}
      role="img"
    />
  );
});
