'use client';

import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import VehicleForm from '@/components/vehicles/VehicleForm';
import styles from './page.module.scss';

export default function NewVehiclePage() {
  return (
    <>
      <Header title="Nové vozidlo" showHomeButton />
      <PageContainer>
        <BackButton className={styles.newVehicle__backButton} />
        <div className={styles.newVehicle__container}>
          <h2 className={styles.newVehicle__title}>Přidat nové vozidlo</h2>
          <VehicleForm />
        </div>
      </PageContainer>
    </>
  );
}
