'use client';

import React from 'react';
import { cn } from '@/lib/utils';

export type PhotoCaptureLayout = 'strip' | 'grid';

export interface PhotoCaptureProps {
  /** Array of image data URLs to display */
  imagePreviews: string[];
  /** Called when remove button is clicked */
  onRemovePhoto: (index: number) => void;
  /** Called when add button is clicked */
  onAddPhotoClick: () => void;
  /** Whether extraction is in progress */
  isProcessing?: boolean;
  /** Layout variant: 'strip' for horizontal scroll, 'grid' for 3-column grid */
  layout: PhotoCaptureLayout;
  /** Optional className for wrapper */
  className?: string;
}

/** Camera icon SVG */
const CameraIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

/** Plus icon SVG */
const PlusIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

/** X icon SVG */
const XIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

/** Remove button for thumbnails */
const RemoveButton = ({
  onClick,
  layout,
}: {
  onClick: () => void;
  layout: PhotoCaptureLayout;
}) => (
  <button
    onClick={onClick}
    className={cn(
      'absolute flex items-center justify-center rounded-full shadow-sm',
      layout === 'strip'
        ? '-top-1 -right-1 w-5 h-5 bg-destructive-300 dark:bg-destructive-200 text-white hover:bg-destructive-400 dark:hover:bg-destructive-300'
        : '-top-2 -right-2 w-6 h-6 bg-destructive text-destructive-foreground shadow-md hover:bg-destructive/90'
    )}
    title="Remove photo"
  >
    <XIcon className={layout === 'strip' ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
  </button>
);

/** Loading spinner */
const LoadingSpinner = ({ layout }: { layout: PhotoCaptureLayout }) => {
  if (layout === 'strip') {
    return (
      <div className="flex-shrink-0 w-12 h-12 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center py-4 mb-3">
      <div className="bg-card/80 rounded-full p-4">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );
};

/**
 * PhotoCapture component - displays photo thumbnails with add/remove functionality.
 * Supports two layouts: horizontal strip (Orders) and 3-column grid (Field-tagging).
 */
export function PhotoCapture({
  imagePreviews,
  onRemovePhoto,
  onAddPhotoClick,
  isProcessing = false,
  layout,
  className,
}: PhotoCaptureProps) {
  const hasPhotos = imagePreviews.length > 0;

  // Empty state - show large capture button
  if (!hasPhotos) {
    return (
      <button
        onClick={onAddPhotoClick}
        className={cn(
          'w-full border-2 border-dashed border-border-input rounded-lg text-center hover:border-primary transition-colors flex flex-col items-center justify-center',
          layout === 'strip' ? 'py-3 flex-row gap-2' : 'p-8',
          className
        )}
      >
        <CameraIcon className={cn(
          'text-muted-foreground',
          layout === 'strip' ? 'w-5 h-5' : 'w-12 h-12 mb-3'
        )} />
        <span className="text-muted-foreground text-sm">
          Tap to capture or drag photos{layout === 'strip' ? '' : ' here'}
        </span>
      </button>
    );
  }

  // Strip layout - horizontal scrolling thumbnails
  if (layout === 'strip') {
    return (
      <div className={cn('flex items-center gap-2 overflow-x-auto py-1.5', isProcessing && 'opacity-50', className)}>
        {imagePreviews.map((preview, index) => (
          <div key={index} className="relative flex-shrink-0">
            <img
              src={preview}
              alt={`Photo ${index + 1}`}
              className="w-12 h-12 object-cover rounded-lg"
            />
            {!isProcessing && (
              <RemoveButton onClick={() => onRemovePhoto(index)} layout={layout} />
            )}
          </div>
        ))}

        {!isProcessing && (
          <>
            <button
              onClick={onAddPhotoClick}
              className="flex-shrink-0 flex items-center justify-center w-12 h-12 rounded-lg border-2 border-border-input hover:border-primary transition-colors"
              title="Add photo"
            >
              <PlusIcon className="w-5 h-5 text-muted-foreground" />
            </button>
            <div className="flex-1 flex items-center justify-center h-12 border-2 border-dashed border-border-input rounded-lg hover:border-primary transition-colors text-muted-foreground text-xs">
              <span>Drag Images Here</span>
            </div>
          </>
        )}

        {isProcessing && <LoadingSpinner layout={layout} />}
      </div>
    );
  }

  // Grid layout - 3-column grid
  return (
    <div className={className}>
      <div className={cn('grid grid-cols-3 gap-2 mb-3', isProcessing && 'opacity-50')}>
        {imagePreviews.map((preview, index) => (
          <div key={index} className="relative aspect-square">
            <img
              src={preview}
              alt={`Photo ${index + 1}`}
              className="w-full h-full object-cover rounded-lg"
            />
            {!isProcessing && (
              <RemoveButton onClick={() => onRemovePhoto(index)} layout={layout} />
            )}
          </div>
        ))}
      </div>

      {isProcessing && <LoadingSpinner layout={layout} />}

      {!isProcessing && (
        <button
          onClick={onAddPhotoClick}
          className="w-full p-4 border-2 border-dashed border-border rounded-lg text-center hover:border-primary transition-colors"
        >
          <CameraIcon className="mx-auto text-muted-foreground w-8 h-8 mb-1" />
          <p className="text-muted-foreground text-sm">+ Add another photo</p>
        </button>
      )}
    </div>
  );
}
