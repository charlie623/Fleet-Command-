'use client';

import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/Button';

export interface SaveSuccessData {
  filename: string;
  folderPath: string;
  webViewLink: string;
}

interface DispatchSaveSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartNew: () => void;
  onPrint: () => void;
  data: SaveSuccessData | null;
}

export function DispatchSaveSuccessModal({
  isOpen,
  onClose,
  onStartNew,
  onPrint,
  data,
}: DispatchSaveSuccessModalProps) {
  if (!data) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Saved to Google Drive</DialogTitle>
        </DialogHeader>

        <div className="text-center py-6">
          {/* Success checkmark */}
          <svg
            className="w-16 h-16 mx-auto text-success mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>

          <p className="text-lg font-medium text-foreground mb-1">
            File saved successfully!
          </p>

          {/* Filename */}
          <p className="text-sm font-mono text-foreground mb-1">
            {data.filename}
          </p>

          {/* Folder path */}
          <p className="text-xs text-muted-foreground mb-4">
            {data.folderPath}
          </p>

          {/* Action links */}
          <div className="flex items-center justify-center gap-4 mb-6">
            <a
              href={data.webViewLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:text-primary/80"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
              Open in Drive
            </a>

            <button
              onClick={onPrint}
              className="inline-flex items-center gap-1.5 text-sm text-foreground hover:text-foreground/80"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                />
              </svg>
              Print
            </button>
          </div>

          {/* Divider */}
          <div className="border-t border-border my-4" />

          {/* What next */}
          <p className="text-sm text-muted-foreground mb-3">
            What would you like to do next?
          </p>

          <div className="flex flex-col gap-2">
            <Button onClick={onStartNew} className="w-full">
              Start New Route
            </Button>
            <Button onClick={onClose} variant="outline" className="w-full">
              Continue Editing
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
