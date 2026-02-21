'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Edit, Trash2, Wrench, Gauge, Plus } from 'lucide-react';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import PhotoGallery from '@/components/files/PhotoGallery';
import DocumentList from '@/components/files/DocumentList';
import ServiceRecordList from '@/components/service-records/ServiceRecordList';
import OdometerChart from '@/components/vehicles/OdometerChart';
import OdometerReadingForm from '@/components/vehicles/OdometerReadingForm';
import OdometerReadingList from '@/components/vehicles/OdometerReadingList';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import FAB from '@/components/ui/FAB';
import { useToast } from '@/lib/contexts/ToastContext';
import type { VehicleWithRelations, OdometerReading, OdometerChartPoint } from '@/lib/types';
import styles from './page.module.scss';

export default function VehicleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { showToast } = useToast();
  const [vehicle, setVehicle] = useState<VehicleWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [coverPhotoId, setCoverPhotoId] = useState<number | null>(null);
  const [readings, setReadings] = useState<OdometerReading[]>([]);
  const [isReadingFormOpen, setIsReadingFormOpen] = useState(false);

  useEffect(() => {
    params.then((p) => {
      const id = parseInt(p.id, 10);
      setVehicleId(id);
      fetchVehicle(id);
      fetchReadings(id);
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
      setCoverPhotoId(data.cover_photo_id ?? null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchReadings = async (id: number) => {
    try {
      const response = await fetch(`/api/vehicles/${id}/odometer-readings`);
      if (!response.ok) return;
      const data = await response.json();
      setReadings(data);
    } catch {
      // non-critical, ignore
    }
  };

  const handleSetCover = async (fileId: number) => {
    if (!vehicleId) return;
    try {
      const response = await fetch(`/api/vehicles/${vehicleId}/cover-photo`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file_id: fileId }),
      });
      if (!response.ok) throw new Error('Chyba při nastavení profilového obrázku');
      setCoverPhotoId(fileId);
      showToast('Profilový obrázek nastaven', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteReading = async (id: number) => {
    try {
      const response = await fetch(`/api/odometer-readings/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Chyba při mazání odečtu.');
      }
      setReadings((prev) => prev.filter((r) => r.id !== id));
      showToast('Odečet smazán', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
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

  const chartPoints = useMemo<OdometerChartPoint[]>(() => {
    const fromRecords = (vehicle?.service_records || [])
      .filter((r) => r.odometer !== null)
      .map((r) => ({
        date: r.date,
        value: r.odometer as number,
        source: 'service_record' as const,
        label: r.notes?.slice(0, 60),
      }));
    const fromReadings = readings.map((r) => ({
      date: r.date,
      value: r.value,
      source: 'reading' as const,
      label: r.notes ?? undefined,
    }));
    return [...fromRecords, ...fromReadings];
  }, [vehicle?.service_records, readings]);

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

          {/* Odometer */}
          <div className={styles.section}>
            <div className={styles.section__header}>
              <h3 className={styles.section__title}>
                <Gauge size={20} />
                Tachometr
              </h3>
              <Button variant="secondary" size="sm" onClick={() => setIsReadingFormOpen(true)}>
                <Plus size={16} />
                Přidat odečet
              </Button>
            </div>
            <OdometerChart points={chartPoints} odometerType={vehicle.odometer_type} />
            <div className={styles.section__subsection}>
              <h4 className={styles.section__subtitle}>Samostatné odečty</h4>
              <OdometerReadingList
                readings={readings}
                odometerType={vehicle.odometer_type}
                onDelete={handleDeleteReading}
                onUpdate={(updated) =>
                  setReadings((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
                }
              />
            </div>
          </div>

          {/* Photos */}
          <div className={styles.section}>
            <h3 className={styles.section__title}>Fotografie</h3>
            <PhotoGallery
              photos={vehicle.photos || []}
              onSetCover={handleSetCover}
              coverPhotoId={coverPhotoId}
            />
          </div>

          {/* Documents */}
          <div className={styles.section}>
            <h3 className={styles.section__title}>Dokumenty</h3>
            <DocumentList
              documents={vehicle.documents || []}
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

        {/* Odometer reading modal */}
        {vehicleId && (
          <OdometerReadingForm
            vehicleId={vehicleId}
            odometerType={vehicle.odometer_type}
            isOpen={isReadingFormOpen}
            onClose={() => setIsReadingFormOpen(false)}
            onCreated={(reading) => setReadings((prev) => [...prev, reading])}
          />
        )}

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
