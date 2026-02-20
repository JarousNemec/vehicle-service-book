'use client';

import { useState, useEffect } from 'react';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import VehicleForm from '@/components/vehicles/VehicleForm';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useToast } from '@/lib/contexts/ToastContext';
import { deleteFile } from '@/lib/utils/api-file-delete';
import type { Vehicle, VehicleFile } from '@/lib/types';
import styles from './page.module.scss';

export default function EditVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const { showToast } = useToast();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [photos, setPhotos] = useState<VehicleFile[]>([]);
  const [documents, setDocuments] = useState<VehicleFile[]>([]);

  useEffect(() => {
    params.then((p) => {
      const id = parseInt(p.id, 10);
      setVehicleId(id);
      fetchVehicle(id);
    });
  }, [params]);

  const fetchVehicle = async (id: number) => {
    try {
      const response = await fetch(`/api/vehicles/${id}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Vozidlo nenalezeno');
        }
        throw new Error('Chyba při načítání vozidla');
      }
      const data = await response.json();
      setVehicle(data);
      setPhotos(data.photos || []);
      setDocuments(data.documents || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDocumentDelete = async (fileId: number) => {
    await deleteFile({
      fileId,
      onSuccess: () => vehicleId && fetchVehicle(vehicleId),
      showToast,
      successMessage: 'Dokument smazán',
    });
  };

  const handlePhotoDelete = async (fileId: number) => {
    await deleteFile({
      fileId,
      onSuccess: () => vehicleId && fetchVehicle(vehicleId),
      showToast,
      successMessage: 'Fotografie smazána',
    });
  };

  if (loading) {
    return (
      <>
        <Header title="Upravit vozidlo" showHomeButton />
        <PageContainer>
          <div className={styles.loading}>
            <LoadingSpinner size="lg" />
          </div>
        </PageContainer>
      </>
    );
  }

  if (error || !vehicle || !vehicleId) {
    return (
      <>
        <Header title="Upravit vozidlo" showHomeButton />
        <PageContainer>
          <BackButton className={styles.editVehicle__backButton} />
          <div className={styles.error}>
            {error || 'Vozidlo nenalezeno'}
          </div>
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <Header title="Upravit vozidlo" showHomeButton />
      <PageContainer>
        <BackButton className={styles.editVehicle__backButton} />
        <div className={styles.editVehicle__container}>
          <h2 className={styles.editVehicle__title}>Upravit vozidlo</h2>

          <VehicleForm
            vehicle={vehicle}
            vehicleId={vehicleId}
            onSuccess={() => {
              fetchVehicle(vehicleId);
            }}
            existingPhotos={photos}
            existingDocuments={documents}
            onPhotoDelete={handlePhotoDelete}
            onDocumentDelete={handleDocumentDelete}
          />
        </div>
      </PageContainer>
    </>
  );
}
