'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import PhotoThumbnail from './PhotoThumbnail';
import type { File as FileType } from '@/lib/types';
import styles from './PhotoGallery.module.scss';

interface PhotoGalleryProps {
  photos: FileType[];
  onDelete?: (id: number) => void;
  columns?: number;
}

export default function PhotoGallery({ photos, onDelete, columns = 3 }: PhotoGalleryProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  if (photos.length === 0) {
    return (
      <div className={styles.emptyState}>
        Žádné fotografie
      </div>
    );
  }

  const openModal = (index: number) => {
    setCurrentIndex(index);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
  };

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') closeModal();
    if (e.key === 'ArrowLeft') goToPrevious();
    if (e.key === 'ArrowRight') goToNext();
  };

  const galleryClass = `${styles.gallery} ${styles[`gallery--cols-${columns}`] || ''}`;

  return (
    <>
      <div className={galleryClass}>
        {photos.map((photo, index) => (
          <PhotoThumbnail
            key={photo.id}
            file={photo}
            onDelete={onDelete}
            onClick={() => openModal(index)}
          />
        ))}
      </div>

      {/* Modal */}
      {modalOpen && (
        <div
          className={styles.modal}
          onClick={closeModal}
          onKeyDown={handleKeyDown}
          tabIndex={0}
        >
          <button
            onClick={closeModal}
            className={styles.closeButton}
            aria-label="Zavřít"
          >
            <X size={32} />
          </button>

          {photos.length > 1 && (
            <>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToPrevious();
                }}
                className={`${styles.navButton} ${styles['navButton--prev']}`}
                aria-label="Předchozí"
              >
                <ChevronLeft size={32} />
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  goToNext();
                }}
                className={`${styles.navButton} ${styles['navButton--next']}`}
                aria-label="Další"
              >
                <ChevronRight size={32} />
              </button>
            </>
          )}

          <div
            className={styles.imageContainer}
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={`/api/files/${photos[currentIndex].id}`}
              alt={photos[currentIndex].original_name}
              fill
              className="object-contain"
              sizes="100vw"
              priority
            />
          </div>

          <div className={styles.counter}>
            {currentIndex + 1} / {photos.length}
          </div>
        </div>
      )}
    </>
  );
}
