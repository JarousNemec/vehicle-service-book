'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import Select from '@/components/ui/Select';
import Button from '@/components/ui/Button';
import FileUploader from '@/components/files/FileUploader';
import PhotoGallery from '@/components/files/PhotoGallery';
import DocumentList from '@/components/files/DocumentList';
import { useToast } from '@/lib/contexts/ToastContext';
import { uploadFile, uploadMixedFiles } from '@/lib/utils/api-file-upload';
import type { Vehicle, CreateVehicleRequest, UpdateVehicleRequest, VehicleFile } from '@/lib/types';
import styles from './VehicleForm.module.scss';

interface VehicleFormProps {
  vehicle?: Vehicle;
  vehicleId?: number;
  onSuccess?: () => void;
  existingPhotos?: VehicleFile[];
  existingDocuments?: VehicleFile[];
  onPhotoDelete?: (id: number) => void;
  onDocumentDelete?: (id: number) => Promise<void>;
}

export default function VehicleForm({ vehicle, vehicleId, onSuccess, existingPhotos, existingDocuments, onPhotoDelete, onDocumentDelete }: VehicleFormProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    name: vehicle?.name || '',
    notes: vehicle?.notes || '',
    odometer_type: (vehicle?.odometer_type || 'km') as 'km' | 'mth',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pendingPhotos, setPendingPhotos] = useState<File[]>([]);
  const [pendingDocuments, setPendingDocuments] = useState<File[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Název vozidla je povinný.';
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
      const url = vehicle ? `/api/vehicles/${vehicle.id}` : '/api/vehicles';
      const method = vehicle ? 'PUT' : 'POST';

      const body: CreateVehicleRequest | UpdateVehicleRequest = {
        name: formData.name.trim(),
        notes: formData.notes.trim() || undefined,
        odometer_type: formData.odometer_type,
      };

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Chyba při ukládání vozidla.');
      }

      const savedVehicle = await response.json();

      // Show success toast for vehicle creation
      if (!vehicle) {
        showToast('Vozidlo bylo úspěšně vytvořeno', 'success');
      } else {
        showToast('Vozidlo bylo úspěšně upraveno', 'success');
      }

      // If creating new vehicle and there are pending files, upload them
      if (!vehicle && (pendingPhotos.length > 0 || pendingDocuments.length > 0)) {
        setUploadingFiles(true);
        await uploadPendingFiles(savedVehicle.id);
        setUploadingFiles(false);
      }

      if (onSuccess) {
        onSuccess();
      } else {
        router.push(`/vehicles/${savedVehicle.id}`);
      }
    } catch (err: any) {
      setError(err.message);
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const uploadPendingFiles = async (newVehicleId: number) => {
    try {
      await uploadMixedFiles(pendingPhotos, pendingDocuments, 'vehicle', newVehicleId);
      showToast('Soubory byly úspěšně nahrány', 'success');
    } catch (err: any) {
      showToast(`Chyba při nahrávání souborů: ${err.message}`, 'warning');
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!vehicleId) {
      throw new Error('Nejprve uložte vozidlo před nahráním fotografií.');
    }

    await uploadFile({
      file,
      entityType: 'vehicle',
      entityId: vehicleId,
      fileCategory: 'photo',
    });

    showToast('Fotografie byla úspěšně nahrána', 'success');
    if (onSuccess) {
      onSuccess();
    } else {
      router.refresh();
    }
  };

  const handleDocumentUpload = async (file: File) => {
    if (!vehicleId) {
      throw new Error('Nejprve uložte vozidlo před nahráním dokumentů.');
    }

    await uploadFile({
      file,
      entityType: 'vehicle',
      entityId: vehicleId,
      fileCategory: 'document',
    });

    showToast('Dokument byl úspěšně nahrán', 'success');
    if (onSuccess) {
      onSuccess();
    } else {
      router.refresh();
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.vehicleForm}>
      <div className={styles.vehicleForm__section}>
        <h3 className={styles.vehicleForm__sectionTitle}>Obecné</h3>
        <Input
          label="Název vozidla"
          name="name"
          value={formData.name}
          onChange={handleChange}
          error={errors.name}
          required
          placeholder="např. Škoda Octavia"
        />

        <Textarea
          label="Poznámky"
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Volitelné poznámky k vozidlu..."
        />

        <Select
          label="Typ měření tachometru"
          name="odometer_type"
          value={formData.odometer_type}
          onChange={handleChange}
          options={[
            { value: 'km', label: 'Kilometry (km)' },
            { value: 'mth', label: 'Motohodiny (mth)' },
          ]}
          required
        />
      </div>

      <div className={styles.vehicleForm__section}>
        <h3 className={styles.vehicleForm__sectionTitle}>Fotografie</h3>
        {existingPhotos && existingPhotos.length > 0 && (
          <PhotoGallery photos={existingPhotos} onDelete={onPhotoDelete} />
        )}
        <FileUploader
          onUpload={handleFileUpload}
          disabled={!vehicleId}
          onPendingFilesChange={setPendingPhotos}
        />
        {!vehicleId && pendingPhotos.length > 0 && (
          <p className={styles.vehicleForm__pendingInfo}>
            Fotografie budou nahrány po vytvoření vozidla
          </p>
        )}
      </div>

      <div className={styles.vehicleForm__section}>
        <h3 className={styles.vehicleForm__sectionTitle}>Dokumenty (PDF)</h3>
        {existingDocuments && existingDocuments.length > 0 && (
          <DocumentList documents={existingDocuments} onDelete={onDocumentDelete} />
        )}
        <FileUploader
          onUpload={handleDocumentUpload}
          accept="application/pdf"
          label="Přidat PDF dokumenty"
          disabled={!vehicleId}
          onPendingFilesChange={setPendingDocuments}
        />
        {!vehicleId && pendingDocuments.length > 0 && (
          <p className={styles.vehicleForm__pendingInfo}>
            Dokumenty budou nahrány po vytvoření vozidla
          </p>
        )}
      </div>

      {error && (
        <div className={styles.vehicleForm__error}>
          {error}
        </div>
      )}

      <div className={styles.vehicleForm__actions}>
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
            ? 'Nahrávání souborů...'
            : vehicle
            ? 'Uložit změny'
            : 'Vytvořit vozidlo'}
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
