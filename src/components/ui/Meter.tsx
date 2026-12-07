import { memo } from 'react';
import { percent } from '../../domain/rules';
import styles from './Meter.module.css';

interface MeterProps {
  value: number;
  max: number;
  kind: 'hp' | 'mp' | 'ip';
  crisis?: boolean;
}

export const Meter = memo(function Meter({ value, max, kind, crisis = false }: MeterProps) {
  return (
    <div
      className={styles.track}
      data-kind={kind}
      data-crisis={crisis || undefined}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div className={styles.fill} style={{ width: `${percent(value, max)}%` }} />
    </div>
  );
});
