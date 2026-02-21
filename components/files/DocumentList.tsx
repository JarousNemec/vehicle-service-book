'use client';

import React, { useState } from 'react';
import { FileText, Download, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import { formatFileSize } from '@/lib/utils/format-file-size';
import type { VehicleFile } from '@/lib/types';
import styles from './DocumentList.module.scss';

const INITIAL_LIMIT = 5;

interface DocumentListProps {
  documents: VehicleFile[];
  onDelete?: (fileId: number) => Promise<void>;
}

export default function DocumentList({ documents, onDelete }: DocumentListProps) {
  const [showAll, setShowAll] = useState(false);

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

  const visible = showAll ? documents : documents.slice(0, INITIAL_LIMIT);

  return (
    <>
      <div className={styles.list}>
        {visible.map((doc) => (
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
      {documents.length > INITIAL_LIMIT && (
        <div className={styles.showAllWrapper}>
          <Button variant="secondary" size="sm" onClick={() => setShowAll(v => !v)}>
            {showAll
              ? <><ChevronUp size={16} /> Zobrazit méně</>
              : <><ChevronDown size={16} /> Zobrazit vše ({documents.length})</>
            }
          </Button>
        </div>
      )}
    </>
  );
}
