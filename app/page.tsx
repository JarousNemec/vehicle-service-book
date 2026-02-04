'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import VehicleSearchBar from '@/components/vehicles/VehicleSearchBar';
import VehicleCard from '@/components/vehicles/VehicleCard';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import FAB from '@/components/ui/FAB';
import type { VehicleWithRelations } from '@/lib/types';
import styles from './page.module.scss';

export default function HomePage() {
  const router = useRouter();
  const [vehicles, setVehicles] = useState<VehicleWithRelations[]>([]);
  const [filteredVehicles, setFilteredVehicles] = useState<VehicleWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchVehicles();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredVehicles(vehicles);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredVehicles(
        vehicles.filter(
          (v) =>
            v.name.toLowerCase().includes(query) ||
            v.notes?.toLowerCase().includes(query)
        )
      );
    }
  }, [searchQuery, vehicles]);

  const fetchVehicles = async () => {
    try {
      const response = await fetch('/api/vehicles');
      if (!response.ok) {
        throw new Error('Chyba při načítání vozidel');
      }
      const data = await response.json();
      setVehicles(data);
      setFilteredVehicles(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Header />
      <PageContainer>
        <div className={styles.home__content}>
          <VehicleSearchBar onSearch={setSearchQuery} />

          {loading ? (
            <div className={styles.loading}>
              <LoadingSpinner size="lg" />
            </div>
          ) : error ? (
            <div className={styles.error}>
              <p className={styles.error__message}>{error}</p>
              <button
                onClick={fetchVehicles}
                className={styles.error__retryButton}
              >
                Zkusit znovu
              </button>
            </div>
          ) : filteredVehicles.length === 0 ? (
            <div className={styles.emptyState}>
              {searchQuery ? (
                <p>Žádná vozidla nenalezena.</p>
              ) : (
                <>
                  <p className={styles.emptyState__message}>Zatím žádná vozidla. Přidejte první vozidlo.</p>
                  <button
                    onClick={() => router.push('/vehicles/new')}
                    className={styles.emptyState__actionButton}
                  >
                    Přidat vozidlo
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className={styles.vehicleGrid}>
              {filteredVehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>
          )}
        </div>

        {/* Floating Action Button */}
        <FAB
          icon={Plus}
          onClick={() => router.push('/vehicles/new')}
          label="Přidat vozidlo"
          variant="primary"
        />
      </PageContainer>
    </>
  );
}
