'use client';

import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Car, Camera, Wrench } from 'lucide-react';
import Card from '@/components/ui/Card';
import type { VehicleWithRelations } from '@/lib/types';
import styles from './VehicleCard.module.scss';

interface VehicleCardProps {
  vehicle: VehicleWithRelations;
}

export default function VehicleCard({ vehicle }: VehicleCardProps) {
  const router = useRouter();
  const coverPhoto = vehicle.cover_photo;

  return (
    <Card onClick={() => router.push(`/vehicles/${vehicle.id}`)} className={styles.vehicleCard}>
      <div className={styles.vehicleCard__container}>
        {/* Photo */}
        <div className={styles.vehicleCard__photo}>
          {coverPhoto ? (
            <Image
              src={`/api/files/${coverPhoto.id}`}
              alt={vehicle.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className={styles.vehicleCard__image}
              loading="lazy"
            />
          ) : (
            <div className={styles.vehicleCard__photoPlaceholder}>
              <Car size={64} />
            </div>
          )}
        </div>

        {/* Content */}
        <div className={styles.vehicleCard__content}>
          <h3 className={styles.vehicleCard__title}>{vehicle.name}</h3>

          {vehicle.notes && (
            <p className={styles.vehicleCard__notes}>
              {vehicle.notes}
            </p>
          )}

          <div className={styles.vehicleCard__stats}>
            <div className={`${styles.vehicleCard__stat} ${styles['vehicleCard__stat--photos']}`}>
              <Camera size={16} />
              <span className={styles.vehicleCard__statValue}>{vehicle.photo_count || 0}</span>
            </div>
            <div className={`${styles.vehicleCard__stat} ${styles['vehicleCard__stat--services']}`}>
              <Wrench size={16} />
              <span className={styles.vehicleCard__statValue}>{vehicle.service_count || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
