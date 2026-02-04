'use client';

import React from 'react';
import { Plus, X } from 'lucide-react';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import IconButton from '@/components/ui/IconButton';
import styles from './PartsListEditor.module.scss';

export interface Part {
  id?: number;
  name: string;
  quantity: string;
  notes: string;
}

interface PartsListEditorProps {
  parts: Part[];
  onChange: (parts: Part[]) => void;
  readOnly?: boolean;
}

export default function PartsListEditor({ parts, onChange, readOnly = false }: PartsListEditorProps) {
  const handleAdd = () => {
    onChange([...parts, { name: '', quantity: '', notes: '' }]);
  };

  const handleRemove = (index: number) => {
    onChange(parts.filter((_, i) => i !== index));
  };

  const handleChange = (index: number, field: keyof Part, value: string) => {
    const updated = parts.map((part, i) =>
      i === index ? { ...part, [field]: value } : part
    );
    onChange(updated);
  };

  return (
    <div className={styles.partsEditor}>
      {parts.map((part, index) => (
        <div key={index} className={styles.partsEditor__part}>
          <div className={styles.partsEditor__partName}>
            <Input
              label="Název dílu"
              value={part.name}
              onChange={(e) => handleChange(index, 'name', e.target.value)}
              placeholder="např. Motorový olej"
              required
              disabled={readOnly}
            />
          </div>
          <div className={styles.partsEditor__partQuantity}>
            <Input
              label="Množství"
              value={part.quantity}
              onChange={(e) => handleChange(index, 'quantity', e.target.value)}
              placeholder="např. 4L"
              disabled={readOnly}
            />
          </div>
          <div className={styles.partsEditor__partNotes}>
            <Input
              label="Poznámka"
              value={part.notes}
              onChange={(e) => handleChange(index, 'notes', e.target.value)}
              placeholder="Volitelná poznámka"
              disabled={readOnly}
            />
          </div>
          {!readOnly && (
            <div className={styles.partsEditor__partActions}>
              <IconButton
                type="button"
                variant="danger"
                size="md"
                icon={<X />}
                ariaLabel="Odstranit díl"
                onClick={() => handleRemove(index)}
              />
            </div>
          )}
        </div>
      ))}

      {!readOnly && (
        <Button type="button" variant="secondary" onClick={handleAdd} className={styles.partsEditor__addButton}>
          <Plus size={18} />
          Přidat díl
        </Button>
      )}

      {parts.length === 0 && (
        <p className={styles.partsEditor__empty}>
          Zatím žádné díly. Klikněte na "Přidat díl" pro přidání položky.
        </p>
      )}
    </div>
  );
}
