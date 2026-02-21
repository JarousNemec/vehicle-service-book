'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import ServiceRecordCard from './ServiceRecordCard';
import Button from '@/components/ui/Button';
import type { ServiceRecordSummary } from '@/lib/types';
import styles from './ServiceRecordList.module.scss';

const INITIAL_LIMIT = 3;

interface ServiceRecordListProps {
  records: ServiceRecordSummary[];
  emptyMessage?: string;
  odometerType?: 'km' | 'mth';
}

export default function ServiceRecordList({
  records,
  emptyMessage = 'Zatím žádné servisní záznamy.',
  odometerType = 'km',
}: ServiceRecordListProps) {
  const [showAll, setShowAll] = useState(false);

  if (records.length === 0) {
    return (
      <div className={styles.recordList__empty}>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  const visible = showAll ? records : records.slice(0, INITIAL_LIMIT);

  return (
    <>
      <div className={styles.recordList}>
        {visible.map((record) => (
          <ServiceRecordCard key={record.id} record={record} odometerType={odometerType} />
        ))}
      </div>
      {records.length > INITIAL_LIMIT && (
        <div className={styles.showAllWrapper}>
          <Button variant="secondary" size="sm" onClick={() => setShowAll(v => !v)}>
            {showAll
              ? <><ChevronUp size={16} /> Zobrazit méně</>
              : <><ChevronDown size={16} /> Zobrazit vše ({records.length})</>
            }
          </Button>
        </div>
      )}
    </>
  );
}
