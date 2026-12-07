import { memo } from 'react';
import type { StatusId } from '../../domain/types';
import { STATUS_BY_ID } from '../../domain/rules';
import styles from './StatusBadges.module.css';

export const StatusBadges = memo(function StatusBadges({ statuses }: { statuses: StatusId[] }) {
  if (statuses.length === 0) return null;
  return (
    <ul className={styles.list}>
      {statuses.map((id) => {
        const status = STATUS_BY_ID[id];
        return (
          <li key={id} className={styles.badge} style={{ background: status.color }} title={status.label}>
            {status.short}
          </li>
        );
      })}
    </ul>
  );
});
