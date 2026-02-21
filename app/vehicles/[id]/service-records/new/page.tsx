'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import ServiceRecordForm from '@/components/service-records/ServiceRecordForm';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import styles from './page.module.scss';

export default function NewServiceRecordPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [vehicleId, setVehicleId] = useState<number | null>(null);
  const [vehicleName, setVehicleName] = useState('');
  const [odometerType, setOdometerType] = useState<'km' | 'mth'>('km');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      setVehicleName(data.name);
      setOdometerType(data.odometer_type || 'km');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <>
        <Header title="Nový servisní záznam" showHomeButton />
        <PageContainer>
          <div className={styles.loading}>
            <LoadingSpinner size="lg" />
          </div>
        </PageContainer>
      </>
    );
  }

  if (error || !vehicleId) {
    return (
      <>
        <Header title="Nový servisní záznam" showHomeButton />
        <PageContainer>
          <BackButton className={styles.newServiceRecord__backButton} />
          <div className={styles.error}>
            {error || 'Vozidlo nenalezeno'}
          </div>
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <Header title={`Nový záznam - ${vehicleName}`} showHomeButton />
      <PageContainer>
        <BackButton className={styles.newServiceRecord__backButton} />
        <div className={styles.newServiceRecord__container}>
          <h2 className={styles.newServiceRecord__title}>Přidat servisní záznam</h2>
          <ServiceRecordForm
            vehicleId={vehicleId}
            vehicleName={vehicleName}
            odometerType={odometerType}
            onSuccess={() => router.push(`/vehicles/${vehicleId}`)}
          />
        </div>
      </PageContainer>
    </>
  );
}
