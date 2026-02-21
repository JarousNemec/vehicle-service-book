'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import PhotoThumbnail from './PhotoThumbnail';
import Button from '@/components/ui/Button';
import type { VehicleFile } from '@/lib/types';
import styles from './PhotoGallery.module.scss';

const INITIAL_LIMIT = 6;

interface PhotoGalleryProps {
  photos: VehicleFile[];
  onDelete?: (id: number) => void;
  columns?: number;
  onSetCover?: (id: number) => void;
  coverPhotoId?: number | null;
}

export default function PhotoGallery({ photos, onDelete, columns = 3, onSetCover, coverPhotoId }: PhotoGalleryProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);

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
  const visiblePhotos = showAll ? photos : photos.slice(0, INITIAL_LIMIT);

  return (
    <>
      <div className={galleryClass}>
        {visiblePhotos.map((photo, index) => (
          <PhotoThumbnail
            key={photo.id}
            file={photo}
            onDelete={onDelete}
            onClick={() => openModal(index)}
            onSetCover={onSetCover}
            isCover={coverPhotoId === photo.id}
          />
        ))}
      </div>
      {photos.length > INITIAL_LIMIT && (
        <div className={styles.showAllWrapper}>
          <Button variant="secondary" size="sm" onClick={() => setShowAll(v => !v)}>
            {showAll
              ? <><ChevronUp size={16} /> Zobrazit méně</>
              : <><ChevronDown size={16} /> Zobrazit vše ({photos.length})</>
            }
          </Button>
        </div>
      )}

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
