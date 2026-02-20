'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import Button from '@/components/ui/Button';
import FileUploader from '@/components/files/FileUploader';
import PhotoGallery from '@/components/files/PhotoGallery';
import PartsListEditor, { Part } from '@/components/service-records/PartsListEditor';
import { useToast } from '@/lib/contexts/ToastContext';
import { getTodayISO, formatDateISO } from '@/lib/utils/date-format';
import { uploadFile, uploadMultipleFiles } from '@/lib/utils/api-file-upload';
import type { ServiceRecord, ServiceRecordWithRelations, CreateServiceRecordRequest, UpdateServiceRecordRequest, VehicleFile } from '@/lib/types';
import styles from './ServiceRecordForm.module.scss';

interface ServiceRecordFormProps {
  vehicleId: number;
  vehicleName: string;
  record?: ServiceRecordWithRelations;
  onSuccess?: () => void;
  odometerType?: 'km' | 'mth';
  existingPhotos?: VehicleFile[];
  onPhotoDelete?: (id: number) => void;
}

export default function ServiceRecordForm({ vehicleId, vehicleName, record, onSuccess, odometerType = 'km', existingPhotos, onPhotoDelete }: ServiceRecordFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    date: record?.date || getTodayISO(),
    odometer: record?.odometer?.toString() || '',
    notes: record?.notes || '',
  });
  const [parts, setParts] = useState<Part[]>(
    record?.parts?.map(p => ({
      id: p.id,
      name: p.name,
      quantity: p.quantity || '',
      notes: p.notes || ''
    })) || []
  );
  const [deletedPartIds, setDeletedPartIds] = useState<number[]>([]);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingPhotos, setPendingPhotos] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const handlePartsChange = (newParts: Part[]) => {
    const removedIds = parts
      .filter(p => p.id && !newParts.find(np => np.id === p.id))
      .map(p => p.id!);
    if (removedIds.length > 0) {
      setDeletedPartIds(prev => [...prev, ...removedIds]);
    }
    setParts(newParts);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.date) {
      newErrors.date = 'Datum je povinné.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
      const url = record
        ? `/api/service-records/${record.id}`
        : `/api/vehicles/${vehicleId}/service-records`;
      const method = record ? 'PUT' : 'POST';

      const body: CreateServiceRecordRequest | UpdateServiceRecordRequest = {
        date: formData.date,
        odometer: formData.odometer ? parseInt(formData.odometer, 10) : undefined,
        notes: formData.notes.trim() || undefined,
      };

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Chyba při ukládání záznamu.');
      }

      const savedRecord = await response.json();

      // Save parts
      if (parts.length > 0) {
        for (const part of parts) {
          if (!part.name.trim()) continue; // Skip empty parts

          if (part.id) {
            // Update existing part
            await fetch(`/api/service-parts/${part.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: part.name,
                quantity: part.quantity,
                notes: part.notes
              }),
            });
          } else {
            // Create new part
            await fetch(`/api/service-records/${savedRecord.id}/parts`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: part.name,
                quantity: part.quantity,
                notes: part.notes
              }),
            });
          }
        }
      }

      // Delete removed parts (edit mode only)
      for (const partId of deletedPartIds) {
        await fetch(`/api/service-parts/${partId}`, { method: 'DELETE' });
      }

      // Show success toast
      if (!record) {
        showToast('Servisní záznam byl úspěšně vytvořen', 'success');
      } else {
        showToast('Servisní záznam byl úspěšně upraven', 'success');
      }

      // If creating new record and there are pending photos, upload them
      if (!record && pendingPhotos.length > 0) {
        setUploadingFiles(true);
        await uploadPendingPhotos(savedRecord.id);
        setUploadingFiles(false);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        router.push(`/service-records/${savedRecord.id}`);
      }
    } catch (err: any) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const uploadPendingPhotos = async (newRecordId: number) => {
    try {
      await uploadMultipleFiles({
        files: pendingPhotos,
        entityType: 'service_record',
        entityId: newRecordId,
        fileCategory: 'photo',
      });
      showToast('Fotografie byly úspěšně nahrány', 'success');
    } catch (err: any) {
      showToast(`Chyba při nahrávání fotografií: ${err.message}`, 'warning');
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!record) {
      throw new Error('Nejprve uložte záznam před nahráním fotografií.');
    }

    await uploadFile({
      file,
      entityType: 'service_record',
      entityId: record.id,
      fileCategory: 'photo',
    });

    showToast('Fotografie byla úspěšně nahrána', 'success');
    if (onSuccess) {
      onSuccess();
    } else {
      router.refresh();
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.recordForm}>
      <Input
        label="Datum"
        name="date"
        type="date"
        value={formData.date}
        onChange={handleChange}
        error={errors.date}
        required
      />

      <Input
        label={`Stav tachometru (${odometerType})`}
        name="odometer"
        type="number"
        value={formData.odometer}
        onChange={handleChange}
        placeholder={odometerType === 'km' ? 'např. 50000' : 'např. 1500'}
        min="0"
      />

      <Textarea
        label="Poznámky"
        name="notes"
        value={formData.notes}
        onChange={handleChange}
        placeholder="Popis provedeného servisu..."
      />

      <div className={styles.recordForm__section}>
        <h3 className={styles.recordForm__sectionTitle}>Použité díly</h3>
        <PartsListEditor parts={parts} onChange={handlePartsChange} />
      </div>

      <div className={styles.recordForm__section}>
        <h3 className={styles.recordForm__sectionTitle}>Fotografie</h3>
        {existingPhotos && existingPhotos.length > 0 && (
          <PhotoGallery photos={existingPhotos} onDelete={onPhotoDelete} />
        )}
        <FileUploader
          onUpload={handleFileUpload}
          disabled={!record}
          onPendingFilesChange={setPendingPhotos}
        />
        {!record && pendingPhotos.length > 0 && (
          <p className={styles.recordForm__photoHint}>
            Fotografie budou nahrány po vytvoření záznamu
          </p>
        )}
      </div>

      {error && (
        <div className={styles.recordForm__error}>
          {error}
        </div>
      )}

      <div className={styles.recordForm__actions}>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={loading || uploadingFiles}
          disabled={loading || uploadingFiles}
        >
          {loading
            ? 'Ukládání...'
            : uploadingFiles
            ? 'Nahrávání fotografií...'
            : record
            ? 'Uložit změny'
            : 'Vytvořit záznam'}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.back()}
        >
          Zrušit
        </Button>
      </div>
    </form>
  );
}
