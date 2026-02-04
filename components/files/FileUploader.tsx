'use client';

import React, { useState, useRef } from 'react';
import { Upload, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import styles from './FileUploader.module.scss';

interface FileUploaderProps {
  onUpload: (file: File) => Promise<void>;
  accept?: string;
  maxSizeMB?: number;
  label?: string;
  disabled?: boolean;
  onPendingFilesChange?: (files: File[]) => void;
}

export default function FileUploader({
  onUpload,
  accept = 'image/jpeg,image/png,image/webp',
  maxSizeMB = 50,
  label = 'Přidat fotografie',
  disabled = false,
  onPendingFilesChange,
}: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;

    const newFiles = Array.from(files);
    const maxSize = maxSizeMB * 1024 * 1024;

    // Validate file sizes
    const oversizedFiles = newFiles.filter(file => file.size > maxSize);
    if (oversizedFiles.length > 0) {
      setError(`Některé soubory překračují limit ${maxSizeMB} MB.`);
      return;
    }

    setError('');
    const updatedFiles = [...selectedFiles, ...newFiles];
    setSelectedFiles(updatedFiles);

    // Notify parent of pending files if in disabled mode
    if (disabled && onPendingFilesChange) {
      onPendingFilesChange(updatedFiles);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  const removeFile = (index: number) => {
    const updatedFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(updatedFiles);

    // Notify parent of pending files if in disabled mode
    if (disabled && onPendingFilesChange) {
      onPendingFilesChange(updatedFiles);
    }
  };

  const handleUploadAll = async () => {
    if (selectedFiles.length === 0) return;

    setUploading(true);
    setError('');

    try {
      for (const file of selectedFiles) {
        await onUpload(file);
      }
      setSelectedFiles([]);
    } catch (err: any) {
      setError(err.message || 'Chyba při nahrávání souborů.');
    } finally {
      setUploading(false);
    }
  };

  const dropzoneClass = `${styles.dropzone} ${isDragging && !disabled ? styles['dropzone--active'] : ''} ${disabled ? styles['dropzone--disabled'] : ''}`;

  return (
    <div className={styles.uploader}>
      <div
        className={dropzoneClass}
        onDragOver={disabled ? undefined : handleDragOver}
        onDragLeave={disabled ? undefined : handleDragLeave}
        onDrop={disabled ? undefined : handleDrop}
        onClick={disabled ? undefined : () => fileInputRef.current?.click()}
      >
        <Upload className={styles.dropzoneIcon} size={48} />
        <p className={styles.dropzoneLabel}>{label}</p>
        {disabled ? (
          <p className={styles.dropzoneHint}>
            Vyberte soubory - budou nahrány po vytvoření
          </p>
        ) : (
          <p className={styles.dropzoneHint}>
            Přetáhněte sem soubory nebo klikněte pro výběr
          </p>
        )}
        <p className={styles.dropzoneSizeLimit}>
          Maximální velikost: {maxSizeMB} MB
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple
          className={styles.fileInput}
          onChange={handleFileSelect}
        />
      </div>

      {selectedFiles.length > 0 && (
        <div className={styles.fileListContainer}>
          <p className={styles.fileListHeader}>Vybrané soubory ({selectedFiles.length}):</p>
          <div className={styles.fileList}>
            {selectedFiles.map((file, index) => (
              <div key={index} className={styles.fileItem}>
                <span className={styles.fileName}>{file.name}</span>
                <button
                  onClick={() => removeFile(index)}
                  className={styles.removeButton}
                  aria-label="Odstranit"
                >
                  <X size={20} />
                </button>
              </div>
            ))}
          </div>

          {!disabled && (
            <Button
              onClick={handleUploadAll}
              loading={uploading}
              disabled={uploading}
              className="w-full"
            >
              {uploading ? 'Nahrávání...' : 'Nahrát soubory'}
            </Button>
          )}
          {disabled && (
            <p className={styles.successMessage}>
              ✓ {selectedFiles.length} {selectedFiles.length === 1 ? 'soubor připraven' : 'soubory připraveny'}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}
    </div>
  );
}
