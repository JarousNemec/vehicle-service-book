'use client';

import React from 'react';
import ServiceRecordCard from './ServiceRecordCard';
import type { ServiceRecordSummary } from '@/lib/types';
import styles from './ServiceRecordList.module.scss';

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
        <ServiceRecordCard key={record.id} record={record} odometerType={odometerType} />
      ))}
    </div>
  );
}
