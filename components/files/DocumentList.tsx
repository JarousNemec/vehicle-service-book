'use client';

import React from 'react';
import { FileText, Download, Trash2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { formatFileSize } from '@/lib/utils/format-file-size';
import type { VehicleFile } from '@/lib/types';
import styles from './DocumentList.module.scss';

interface DocumentListProps {
  documents: VehicleFile[];
  onDelete?: (fileId: number) => Promise<void>;
}

export default function DocumentList({ documents, onDelete }: DocumentListProps) {
  const handleDownload = (fileId: number, originalName: string) => {
    window.open(`/api/files/${fileId}`, '_blank');
  };

  const handleDelete = async (fileId: number, originalName: string) => {
    if (!confirm(`Opravdu chcete smazat dokument "${originalName}"?`)) {
      return;
    }
    if (onDelete) {
      await onDelete(fileId);
    }
  };

  if (documents.length === 0) {
    return (
      <div className={styles.emptyState}>
        Žádné dokumenty. Nahrajte první dokument.
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {documents.map((doc) => (
        <Card key={doc.id} className={styles.documentCard}>
          <div className={styles.documentContent}>
            <div className={styles.icon}>
              <FileText size={32} />
            </div>
            <div className={styles.info}>
              <h4 className={styles.fileName}>{doc.original_name}</h4>
              <p className={styles.metadata}>
                {formatFileSize(doc.size)} • {new Date(doc.uploaded_at).toLocaleDateString('cs-CZ')}
              </p>
            </div>
            <div className={styles.actions}>
              <Button
                variant="secondary"
                onClick={() => handleDownload(doc.id, doc.original_name)}
              >
                <Download size={18} />
              </Button>
              {onDelete && (
                <Button
                  variant="danger"
                  onClick={() => handleDelete(doc.id, doc.original_name)}
                >
                  <Trash2 size={18} />
                </Button>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
