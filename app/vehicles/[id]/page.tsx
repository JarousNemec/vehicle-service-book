'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Edit, Trash2, Wrench } from 'lucide-react';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import PhotoGallery from '@/components/files/PhotoGallery';
import DocumentList from '@/components/files/DocumentList';
import ServiceRecordList from '@/components/service-records/ServiceRecordList';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import FAB from '@/components/ui/FAB';
import { useToast } from '@/lib/contexts/ToastContext';
import { deleteFile } from '@/lib/utils/api-file-delete';
import type { VehicleWithRelations } from '@/lib/types';
import styles from './page.module.scss';

export default function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [vehicle, setVehicle] = useState<VehicleWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [vehicleId, setVehicleId] = useState<number | null>(null);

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
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!vehicleId || !confirm('Opravdu chcete smazat toto vozidlo? Všechny související záznamy budou také smazány.')) {
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch(`/api/vehicles/${vehicleId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Chyba při mazání vozidla');
      }

      showToast('Vozidlo bylo úspěšně smazáno', 'success');
      router.push('/');
    } catch (err: any) {
      showToast(err.message, 'error');
      setDeleting(false);
    }
  };

  const handlePhotoDelete = async (fileId: number) => {
    await deleteFile({
      fileId,
      onSuccess: () => {
        if (vehicleId) {
          fetchVehicle(vehicleId);
        }
      },
      showToast,
      successMessage: 'Fotografie byla úspěšně smazána',
    });
  };

  const handleDocumentDelete = async (fileId: number) => {
    await deleteFile({
      fileId,
      onSuccess: () => {
        if (vehicleId) {
          fetchVehicle(vehicleId);
        }
      },
      showToast,
      successMessage: 'Dokument byl úspěšně smazán',
    });
  };

  if (loading) {
    return (
      <>
        <Header title="Detail vozidla" showHomeButton />
        <PageContainer>
          <div className={styles.loading}>
            <LoadingSpinner size="lg" />
          </div>
        </PageContainer>
      </>
    );
  }

  if (error || !vehicle) {
    return (
      <>
        <Header title="Detail vozidla" showHomeButton />
        <PageContainer>
          <BackButton className={styles.vehicleDetail__backButton} />
          <div className={styles.error}>
            <p className={styles.error__message}>{error || 'Vozidlo nenalezeno'}</p>
            <Button onClick={() => router.push('/')}>Zpět na seznam</Button>
          </div>
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <Header title={vehicle.name} showHomeButton />
      <PageContainer>
        <div className={styles.vehicleDetail__content}>
          <div className={styles.headerSection}>
            <BackButton />
            <div className={styles.headerSection__actions}>
              <Button
                variant="secondary"
                onClick={() => router.push(`/vehicles/${vehicle.id}/edit`)}
              >
                <Edit size={18} />
                Upravit
              </Button>
              <Button
                variant="danger"
                onClick={handleDelete}
                loading={deleting}
                disabled={deleting}
              >
                <Trash2 size={18} />
                Smazat
              </Button>
            </div>
          </div>

          {/* Notes */}
          {vehicle.notes && (
            <div className={styles.notesSection}>
              <h3 className={styles.notesSection__title}>Poznámky</h3>
              <p className={styles.notesSection__content}>{vehicle.notes}</p>
            </div>
          )}

          {/* Photos */}
          <div className={styles.section}>
            <h3 className={styles.section__title}>Fotografie</h3>
            <PhotoGallery
              photos={vehicle.photos || []}
              onDelete={handlePhotoDelete}
            />
          </div>

          {/* Documents */}
          <div className={styles.section}>
            <h3 className={styles.section__title}>Dokumenty</h3>
            <DocumentList
              documents={vehicle.documents || []}
              onDelete={handleDocumentDelete}
            />
          </div>

          {/* Service Records */}
          <div className={styles.section}>
            <h3 className={styles.section__title}>Servisní záznamy</h3>
            <ServiceRecordList
              records={vehicle.service_records || []}
              emptyMessage="Zatím žádné servisní záznamy. Přidejte první záznam."
              odometerType={vehicle.odometer_type}
            />
          </div>
        </div>

        {/* Floating Action Button for adding service record */}
        <FAB
          icon={Wrench}
          onClick={() => router.push(`/vehicles/${vehicle.id}/service-records/new`)}
          label="Přidat servisní záznam"
          variant="success"
        />
      </PageContainer>
    </>
  );
}
