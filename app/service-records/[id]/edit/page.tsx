'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import ServiceRecordForm from '@/components/service-records/ServiceRecordForm';
import PhotoGallery from '@/components/files/PhotoGallery';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import type { ServiceRecordWithRelations } from '@/lib/types';
import styles from './page.module.scss';

export default function EditServiceRecordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [record, setRecord] = useState<ServiceRecordWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recordId, setRecordId] = useState<number | null>(null);
  const [photos, setPhotos] = useState<any[]>([]);

  useEffect(() => {
    params.then((p) => {
      const id = parseInt(p.id, 10);
      setRecordId(id);
      fetchRecord(id);
    });
  }, [params]);

  const fetchRecord = async (id: number) => {
    try {
      const response = await fetch(`/api/service-records/${id}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Servisní záznam nenalezen');
        }
        throw new Error('Chyba při načítání záznamu');
      }
      const data = await response.json();
      setRecord(data);
      setPhotos(data.photos || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoDelete = async (fileId: number) => {
    try {
      const response = await fetch(`/api/files/${fileId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Chyba při mazání fotografie');
      }

      if (recordId) {
        fetchRecord(recordId);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <>
        <Header title="Upravit záznam" showHomeButton />
        <PageContainer>
          <div className={styles.loading}>
            <LoadingSpinner size="lg" />
          </div>
        </PageContainer>
      </>
    );
  }

  if (error || !record || !recordId) {
    return (
      <>
        <Header title="Upravit záznam" showHomeButton />
        <PageContainer>
          <BackButton className={styles.editServiceRecord__backButton} />
          <div className={styles.error}>
            {error || 'Záznam nenalezen'}
          </div>
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <Header title="Upravit servisní záznam" showHomeButton />
      <PageContainer>
        <BackButton className={styles.editServiceRecord__backButton} />
        <div className={styles.editServiceRecord__container}>
          <h2 className={styles.editServiceRecord__title}>Upravit záznam</h2>

          <ServiceRecordForm
            vehicleId={record.vehicle_id}
            vehicleName={record.vehicle?.name || ''}
            record={record}
            odometerType={record.vehicle?.odometer_type || 'km'}
            onSuccess={() => {
              fetchRecord(recordId);
            }}
          />

          {photos.length > 0 && (
            <div className={styles.photosSection}>
              <h3 className={styles.photosSection__title}>Stávající fotografie</h3>
              <PhotoGallery photos={photos} onDelete={handlePhotoDelete} />
            </div>
          )}
        </div>
      </PageContainer>
    </>
  );
}
