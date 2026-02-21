'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import { useToast } from '@/lib/contexts/ToastContext';
import { getTodayISO } from '@/lib/utils/date-format';
import type { OdometerReading } from '@/lib/types';
import styles from './OdometerReadingForm.module.scss';

interface OdometerReadingFormProps {
  vehicleId: number;
  odometerType: 'km' | 'mth';
  isOpen: boolean;
  onClose: () => void;
  onCreated: (reading: OdometerReading) => void;
}

export default function OdometerReadingForm({
  vehicleId,
  odometerType,
  isOpen,
  onClose,
  onCreated,
}: OdometerReadingFormProps) {
  const { showToast } = useToast();
  const [date, setDate] = useState(getTodayISO());
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<{ date?: string; value?: string }>({});

  const unit = odometerType === 'km' ? 'km' : 'mth';

  const validate = (): boolean => {
    const errs: { date?: string; value?: string } = {};
    if (!date) errs.date = 'Datum je povinné.';
    if (!value.trim()) {
      errs.value = 'Hodnota tachometru je povinná.';
    } else if (!Number.isInteger(Number(value)) || Number(value) < 0) {
      errs.value = 'Zadejte kladné celé číslo.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      const response = await fetch(`/api/vehicles/${vehicleId}/odometer-readings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, value: parseInt(value, 10), notes: notes.trim() || undefined }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Chyba při ukládání odečtu.');
      }

      const reading: OdometerReading = await response.json();
      showToast('Odečet tachometru přidán', 'success');
      onCreated(reading);
      handleClose();
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setDate(getTodayISO());
    setValue('');
    setNotes('');
    setErrors({});
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={handleClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modal__header}>
          <h3 className={styles.modal__title}>Přidat odečet tachometru</h3>
          <button className={styles.modal__close} onClick={handleClose} aria-label="Zavřít">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.modal__body}>
          <Input
            label="Datum"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            error={errors.date}
            required
          />

          <Input
            label={`Stav tachometru (${unit})`}
            type="number"
            min={0}
            step={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={errors.value}
            placeholder={`Zadejte hodnotu v ${unit}`}
            required
          />

          <Textarea
            label="Poznámka (volitelné)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
          />

          <div className={styles.modal__actions}>
            <Button type="button" variant="secondary" onClick={handleClose} disabled={saving}>
              Zrušit
            </Button>
            <Button type="submit" loading={saving} disabled={saving}>
              Uložit
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
