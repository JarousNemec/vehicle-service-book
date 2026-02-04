/**
 * File deletion utility for client-side operations
 */

export interface DeleteFileOptions {
  fileId: number;
  onSuccess: () => void;
  showToast: (message: string, type: 'success' | 'error') => void;
  successMessage: string;
}

/**
 * Delete a file via API and handle the response
 * @throws Error if deletion fails
 */
export async function deleteFile(options: DeleteFileOptions): Promise<void> {
  const { fileId, onSuccess, showToast, successMessage } = options;

  try {
    const response = await fetch(`/api/files/${fileId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Chyba při mazání souboru');
    }

    onSuccess();
    showToast(successMessage, 'success');
  } catch (err: any) {
    showToast(err.message, 'error');
  }
}
