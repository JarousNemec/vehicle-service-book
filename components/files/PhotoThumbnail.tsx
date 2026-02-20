'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Trash2, Star } from 'lucide-react';
import type { VehicleFile } from '@/lib/types';
import styles from './PhotoThumbnail.module.scss';

interface PhotoThumbnailProps {
  file: VehicleFile;
  onDelete?: (id: number) => void;
  onClick?: () => void;
  onSetCover?: (id: number) => void;
  isCover?: boolean;
}

export default function PhotoThumbnail({ file, onDelete, onClick, onSetCover, isCover }: PhotoThumbnailProps) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onDelete || !confirm('Opravdu chcete smazat tuto fotografii?')) return;

    setDeleting(true);
    try {
      await onDelete(file.id);
    } catch (error) {
      console.error('Delete error:', error);
      setDeleting(false);
    }
  };

  const handleSetCover = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSetCover?.(file.id);
  };

  return (
    <div className={styles.thumbnail} onClick={onClick}>
      <Image
        src={`/api/files/${file.id}`}
        alt={file.original_name}
        fill
        sizes="(max-width: 768px) 50vw, 33vw"
        loading="lazy"
      />

      {isCover && (
        <div className={styles.coverBadge} aria-label="Profilový obrázek">
          <Star size={14} fill="currentColor" />
        </div>
      )}

      {onSetCover && !isCover && (
        <button
          onClick={handleSetCover}
          className={styles.setCoverButton}
          aria-label="Nastavit jako profilový obrázek"
        >
          <Star size={16} />
        </button>
      )}

      {onDelete && (
        <button
          onClick={handleDelete}
          disabled={deleting}
          className={styles.deleteButton}
          aria-label="Smazat fotografii"
        >
          <Trash2 size={16} />
        </button>
      )}

      {deleting && (
        <div className={styles.loadingOverlay}>
          <div className={styles.spinner} />
        </div>
      )}
    </div>
  );
}
