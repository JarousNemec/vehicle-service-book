'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Gauge, Camera } from 'lucide-react';
import Card from '@/components/ui/Card';
import { formatDateCzech } from '@/lib/utils/date-format';
import type { ServiceRecordSummary } from '@/lib/types';
import styles from './ServiceRecordCard.module.scss';

interface ServiceRecordCardProps {
  record: ServiceRecordSummary;
  vehicleName?: string;
  showVehicleName?: boolean;
  odometerType?: 'km' | 'mth';
}

export default function ServiceRecordCard({ record, vehicleName, showVehicleName = false, odometerType = 'km' }: ServiceRecordCardProps) {
  const router = useRouter();

  return (
    <Card onClick={() => router.push(`/service-records/${record.id}`)} className={styles.recordCard}>
      <div className={styles.recordCard__content}>
        <div className={styles.recordCard__header}>
          <div className={styles.recordCard__date}>
            <Calendar size={18} />
            <span>{formatDateCzech(record.date)}</span>
          </div>

          {record.photo_count !== undefined && record.photo_count > 0 && (
            <div className={styles.recordCard__photoCount}>
              <Camera size={16} />
              <span>{record.photo_count}</span>
            </div>
          )}
        </div>

        {record.odometer !== null && (
          <div className={styles.recordCard__odometer}>
            <Gauge size={16} />
            <span>{record.odometer.toLocaleString('cs-CZ')} {odometerType}</span>
          </div>
        )}

        {record.notes && (
          <p className={styles.recordCard__notes}>
            {record.notes}
          </p>
        )}
      </div>
    </Card>
  );
}
