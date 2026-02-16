import { useState, useCallback } from 'react';

export interface UsePdfPreviewReturn {
  previewPdfUrl: string | null;
  setPreviewPdfUrl: (url: string | null) => void;
  clearPreview: () => void;
}

export function usePdfPreview(): UsePdfPreviewReturn {
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);

  const clearPreview = useCallback(() => {
    setPreviewPdfUrl(null);
  }, []);

  return {
    previewPdfUrl,
    setPreviewPdfUrl,
    clearPreview,
  };
}
