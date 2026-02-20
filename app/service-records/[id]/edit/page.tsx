'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import ServiceRecordForm from '@/components/service-records/ServiceRecordForm';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useToast } from '@/lib/contexts/ToastContext';
import { deleteFile } from '@/lib/utils/api-file-delete';
import type { ServiceRecordWithRelations, VehicleFile } from '@/lib/types';
import styles from './page.module.scss';

export default function EditServiceRecordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { showToast } = useToast();
  const [record, setRecord] = useState<ServiceRecordWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [recordId, setRecordId] = useState<number | null>(null);
  const [photos, setPhotos] = useState<VehicleFile[]>([]);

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
    await deleteFile({
      fileId,
      onSuccess: () => recordId && fetchRecord(recordId),
      showToast,
      successMessage: 'Fotografie smazána',
    });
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
            existingPhotos={photos}
            onPhotoDelete={handlePhotoDelete}
          />
        </div>
      </PageContainer>
    </>
  );
}
