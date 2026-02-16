'use client';

import { Button } from '@/components/ui/Button';

interface DispatchPdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewPdfUrl: string | null;
  filename: string;
  truck: string;
}

export function DispatchPdfPreviewModal({
  isOpen,
  onClose,
  previewPdfUrl,
  filename,
  truck,
}: DispatchPdfPreviewModalProps) {
  if (!isOpen || !previewPdfUrl) return null;

  const handleShare = async () => {
    if (!previewPdfUrl) return;

    try {
      const response = await fetch(previewPdfUrl);
      const blob = await response.blob();
      const file = new File([blob], filename, { type: 'application/pdf' });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `Driver Sheet - ${truck || 'Route'}`,
        });
      } else {
        // Fallback to download on unsupported platforms
        const link = document.createElement('a');
        link.href = previewPdfUrl;
        link.download = filename;
        link.click();
      }
    } catch (err) {
      // User cancelled share - ignore AbortError
      if ((err as Error).name !== 'AbortError') {
        console.error('Share failed:', err);
      }
    }
  };

  const handleDownload = () => {
    if (previewPdfUrl) {
      const link = document.createElement('a');
      link.href = previewPdfUrl;
      link.download = filename;
      link.click();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex flex-col">
      {/* Header */}
      <div className="bg-card p-3 flex justify-between items-center border-b shrink-0">
        <span className="font-semibold text-foreground">
          Driver Sheet Preview
        </span>
        <div className="flex items-center gap-3">
          <button
            onClick={handleShare}
            className="text-muted-foreground hover:text-foreground p-1"
            aria-label="Share PDF"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v10M8 8l4-4 4 4M5 12v6a2 2 0 002 2h10a2 2 0 002-2v-6" />
            </svg>
          </button>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1"
            aria-label="Close preview"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* PDF Viewer */}
      <div className="flex-1 bg-border">
        <iframe
          src={previewPdfUrl}
          className="w-full h-full border-0"
          title="PDF Preview"
        />
      </div>

      {/* Footer */}
      <div className="bg-card p-3 border-t shrink-0">
        <Button
          onClick={handleDownload}
          className="w-full"
        >
          Download PDF
        </Button>
      </div>
    </div>
  );
}
