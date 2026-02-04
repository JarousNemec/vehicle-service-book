'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import VehicleForm from '@/components/vehicles/VehicleForm';
import PhotoGallery from '@/components/files/PhotoGallery';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import type { Vehicle } from '@/lib/types';
import styles from './page.module.scss';

export default function EditVehiclePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [photos, setPhotos] = useState<any[]>([]);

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

      if (vehicleId) {
        fetchVehicle(vehicleId);
      }
    } catch (err: any) {
      alert(err.message);
    }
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
