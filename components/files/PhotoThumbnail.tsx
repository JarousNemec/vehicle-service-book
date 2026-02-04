'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Trash2 } from 'lucide-react';
import type { File as FileType } from '@/lib/types';
import styles from './PhotoThumbnail.module.scss';

interface PhotoThumbnailProps {
  file: FileType;
  onDelete?: (id: number) => void;
  onClick?: () => void;
}

export default function PhotoThumbnail({ file, onDelete, onClick }: PhotoThumbnailProps) {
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

  return (
    <div className={styles.thumbnail} onClick={onClick}>
      <Image
        src={`/api/files/${file.id}`}
        alt={file.original_name}
        fill
        sizes="(max-width: 768px) 50vw, 33vw"
        className="object-cover"
        loading="lazy"
      />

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
