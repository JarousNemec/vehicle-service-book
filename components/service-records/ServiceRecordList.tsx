'use client';

import React from 'react';
import ServiceRecordCard from './ServiceRecordCard';
import type { ServiceRecordSummary } from '@/lib/types';
import styles from './ServiceRecordList.module.scss';

interface ServiceRecordListProps {
  records: ServiceRecordSummary[];
  emptyMessage?: string;
}

export default function ServiceRecordList({
  records,
  emptyMessage = 'Zatím žádné servisní záznamy.',
}: ServiceRecordListProps) {
  if (records.length === 0) {
    return (
      <div className={styles.recordList__empty}>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={styles.recordList}>
      {records.map((record) => (
        <ServiceRecordCard key={record.id} record={record} />
      ))}
    </div>
  );
}
