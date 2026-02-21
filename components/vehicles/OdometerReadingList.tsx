'use client';

import { useState } from 'react';
import { Trash2, Pencil, Check, X, ChevronDown, ChevronUp } from 'lucide-react';
import IconButton from '@/components/ui/IconButton';
import Button from '@/components/ui/Button';
import { formatDateCzech } from '@/lib/utils/date-format';
import { useToast } from '@/lib/contexts/ToastContext';
import type { OdometerReading } from '@/lib/types';
import styles from './OdometerReadingList.module.scss';

const INITIAL_LIMIT = 5;

interface OdometerReadingListProps {
  readings: OdometerReading[];
  odometerType: 'km' | 'mth';
  onDelete: (id: number) => void;
  onUpdate: (updated: OdometerReading) => void;
}

interface EditState {
  date: string;
  value: string;
  notes: string;
}

export default function OdometerReadingList({
  readings,
  odometerType,
  onDelete,
  onUpdate,
}: OdometerReadingListProps) {
  const { showToast } = useToast();
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editState, setEditState] = useState<EditState>({ date: '', value: '', notes: '' });
  const [showAll, setShowAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const unit = odometerType === 'km' ? 'km' : 'mth';

  const startEdit = (r: OdometerReading) => {
    setEditingId(r.id);
    setEditState({ date: r.date, value: String(r.value), notes: r.notes ?? '' });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const saveEdit = async (id: number) => {
    const value = parseInt(editState.value, 10);
    if (!editState.date) { showToast('Datum je povinné.', 'error'); return; }
    if (isNaN(value) || value < 0) { showToast('Zadejte kladné celé číslo.', 'error'); return; }

    setSaving(true);
    try {
      const response = await fetch(`/api/odometer-readings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date: editState.date,
          value,
          notes: editState.notes.trim() || null,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Chyba při ukládání.');
      }
      const updated: OdometerReading = await response.json();
      onUpdate(updated);
      setEditingId(null);
      showToast('Odečet upraven', 'success');
    } catch (err: any) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Opravdu chcete smazat tento odečet?')) return;
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  if (readings.length === 0) {
    return <p className={styles.empty}>Zatím žádné samostatné odečty.</p>;
  }

  const sorted = [...readings].sort((a, b) => b.date.localeCompare(a.date));
  const visible = showAll ? sorted : sorted.slice(0, INITIAL_LIMIT);

  return (
    <>
    <ul className={styles.list}>
      {visible.map((r) => {
        const isEditing = editingId === r.id;
        return (
          <li key={r.id} className={`${styles.list__item} ${isEditing ? styles['list__item--editing'] : ''}`}>
            {isEditing ? (
              <>
                <div className={styles.list__fields}>
                  <input
                    type="date"
                    value={editState.date}
                    onChange={(e) => setEditState((s) => ({ ...s, date: e.target.value }))}
                    className={styles.list__input}
                    disabled={saving}
                  />
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={editState.value}
                    onChange={(e) => setEditState((s) => ({ ...s, value: e.target.value }))}
                    className={`${styles.list__input} ${styles['list__input--value']}`}
                    disabled={saving}
                    aria-label={`Hodnota v ${unit}`}
                  />
                  <span className={styles.list__unit}>{unit}</span>
                  <input
                    type="text"
                    value={editState.notes}
                    onChange={(e) => setEditState((s) => ({ ...s, notes: e.target.value }))}
                    className={`${styles.list__input} ${styles['list__input--notes']}`}
                    placeholder="Poznámka"
                    disabled={saving}
                  />
                </div>
                <div className={styles.list__editActions}>
                  <IconButton
                    icon={<Check size={15} />}
                    ariaLabel="Uložit"
                    variant="success"
                    size="sm"
                    onClick={() => saveEdit(r.id)}
                    disabled={saving}
                  />
                  <IconButton
                    icon={<X size={15} />}
                    ariaLabel="Zrušit"
                    variant="secondary"
                    size="sm"
                    onClick={cancelEdit}
                    disabled={saving}
                  />
                </div>
              </>
            ) : (
              <>
                <div className={styles.list__info}>
                  <span className={styles.list__date}>
                    {formatDateCzech(r.date + 'T12:00:00')}
                  </span>
                  <span className={styles.list__value}>
                    {r.value.toLocaleString('cs-CZ')} {unit}
                  </span>
                  {r.notes && (
                    <span className={styles.list__notes}>{r.notes}</span>
                  )}
                </div>
                <div className={styles.list__actions}>
                  <IconButton
                    icon={<Pencil size={14} />}
                    ariaLabel="Upravit odečet"
                    variant="secondary"
                    size="sm"
                    onClick={() => startEdit(r)}
                  />
                  <IconButton
                    icon={<Trash2 size={14} />}
                    ariaLabel="Smazat odečet"
                    variant="danger"
                    size="sm"
                    onClick={() => handleDelete(r.id)}
                    disabled={deletingId === r.id}
                  />
                </div>
              </>
            )}
          </li>
        );
      })}
    </ul>
    {sorted.length > INITIAL_LIMIT && (
      <div className={styles.showAllWrapper}>
        <Button variant="secondary" size="sm" onClick={() => setShowAll(v => !v)}>
          {showAll
            ? <><ChevronUp size={16} /> Zobrazit méně</>
            : <><ChevronDown size={16} /> Zobrazit vše ({sorted.length})</>
          }
        </Button>
      </div>
    )}
    </>
  );
}
