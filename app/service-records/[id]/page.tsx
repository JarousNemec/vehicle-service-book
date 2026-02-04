'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Edit, Trash2, Car, Calendar, Gauge } from 'lucide-react';
import Header from '@/components/layout/Header';
import PageContainer from '@/components/layout/PageContainer';
import BackButton from '@/components/layout/BackButton';
import PhotoGallery from '@/components/files/PhotoGallery';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useToast } from '@/lib/contexts/ToastContext';
import { formatDateCzech } from '@/lib/utils/date-format';
import { deleteFile } from '@/lib/utils/api-file-delete';
import type { ServiceRecordWithRelations } from '@/lib/types';
import styles from './page.module.scss';

export default function ServiceRecordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [record, setRecord] = useState<ServiceRecordWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [recordId, setRecordId] = useState<number | null>(null);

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
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!recordId || !confirm('Opravdu chcete smazat tento servisní záznam?')) {
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch(`/api/service-records/${recordId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Chyba při mazání záznamu');
      }

      showToast('Servisní záznam byl úspěšně smazán', 'success');
      if (record?.vehicle) {
        router.push(`/vehicles/${record.vehicle.id}`);
      } else {
        router.push('/');
      }
    } catch (err: any) {
      showToast(err.message, 'error');
      setDeleting(false);
    }
  };

  const handlePhotoDelete = async (fileId: number) => {
    await deleteFile({
      fileId,
      onSuccess: () => {
        if (recordId) {
          fetchRecord(recordId);
        }
      },
      showToast,
      successMessage: 'Fotografie byla úspěšně smazána',
    });
  };

  if (loading) {
    return (
      <>
        <Header title="Detail záznamu" showHomeButton />
        <PageContainer>
          <div className={styles.loading}>
            <LoadingSpinner size="lg" />
          </div>
        </PageContainer>
      </>
    );
  }

  if (error || !record) {
    return (
      <>
        <Header title="Detail záznamu" showHomeButton />
        <PageContainer>
          <BackButton className={styles.serviceRecordDetail__backButton} />
          <div className={styles.error}>
            <p className={styles.error__message}>{error || 'Záznam nenalezen'}</p>
            <Button onClick={() => router.back()}>Zpět</Button>
          </div>
        </PageContainer>
      </>
    );
  }

  return (
    <>
      <Header title="Servisní záznam" showHomeButton />
      <PageContainer>
        <div className={styles.serviceRecordDetail__content}>
          <div className={styles.headerSection}>
            <BackButton />
            <div className={styles.headerSection__actions}>
              <Button
                variant="secondary"
                onClick={() => router.push(`/service-records/${record.id}/edit`)}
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

          {/* Vehicle Link */}
          {record.vehicle && (
            <Link
              href={`/vehicles/${record.vehicle.id}`}
              className={styles.vehicleLink}
            >
              <Car size={18} />
              {record.vehicle.name}
            </Link>
          )}

          {/* Details */}
          <div className={styles.detailsSection}>
            <div className={styles.detailItem}>
              <Calendar className={styles.detailItem__icon} size={20} />
              <span className={styles.detailItem__label}>Datum:</span>
              <span>{formatDateCzech(record.date)}</span>
            </div>

            {record.odometer !== null && (
              <div className={styles.detailItem}>
                <Gauge className={styles.detailItem__icon} size={20} />
                <span className={styles.detailItem__label}>Tachometr:</span>
                <span>
                  {record.odometer.toLocaleString('cs-CZ')} {record.vehicle?.odometer_type || 'km'}
                </span>
              </div>
            )}
          </div>

          {/* Notes */}
          {record.notes && (
            <div className={styles.notesSection}>
              <h3 className={styles.notesSection__title}>Poznámky</h3>
              <p className={styles.notesSection__content}>
                {record.notes}
              </p>
            </div>
          )}

          {/* Parts List */}
          {record.parts && record.parts.length > 0 && (
            <div className={styles.section}>
              <h3 className={styles.section__title}>Použité díly</h3>
              <div className={styles.partsTable}>
                <table className={styles.partsTable__table}>
                  <thead className={styles.partsTable__head}>
                    <tr>
                      <th className={styles.partsTable__headerCell}>Název</th>
                      <th className={styles.partsTable__headerCell}>Množství</th>
                      <th className={styles.partsTable__headerCell}>Poznámka</th>
                    </tr>
                  </thead>
                  <tbody className={styles.partsTable__body}>
                    {record.parts.map((part, idx) => (
                      <tr
                        key={part.id}
                        className={idx % 2 === 0 ? styles.partsTable__rowEven : styles.partsTable__rowOdd}
                      >
                        <td className={styles.partsTable__cell}>{part.name}</td>
                        <td className={styles.partsTable__cell}>{part.quantity || '-'}</td>
                        <td className={`${styles.partsTable__cell} ${styles.partsTable__cellNotes}`}>{part.notes || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Photos */}
          <div className={styles.section}>
            <h3 className={styles.section__title}>Fotografie</h3>
            <PhotoGallery
              photos={record.photos || []}
              onDelete={handlePhotoDelete}
            />
          </div>
        </div>
      </PageContainer>
    </>
  );
}
