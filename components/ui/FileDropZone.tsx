'use client';

import React, { useState, useCallback, useEffect } from 'react';

interface FileDropZoneProps {
  onFilesDropped: (files: File[]) => void;
  accept?: string;
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
  /** Show full-screen overlay when dragging (default: true) */
  fullScreen?: boolean;
}

export function FileDropZone({
  onFilesDropped,
  accept = 'image/*',
  disabled = false,
  children,
  className = '',
  fullScreen = true,
}: FileDropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);

  // Handle drag events on window for full-screen mode
  useEffect(() => {
    if (!fullScreen || disabled) return;

    const handleWindowDragEnter = (e: DragEvent) => {
      e.preventDefault();
      setDragCounter(prev => prev + 1);
      if (e.dataTransfer?.types.includes('Files')) {
        setIsDragOver(true);
      }
    };

    const handleWindowDragLeave = (e: DragEvent) => {
      e.preventDefault();
      setDragCounter(prev => {
        const newCount = prev - 1;
        if (newCount <= 0) {
          setIsDragOver(false);
          return 0;
        }
        return newCount;
      });
    };

    const handleWindowDragOver = (e: DragEvent) => {
      e.preventDefault();
    };

    const handleWindowDrop = (e: DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      setDragCounter(0);

      if (disabled) return;

      const files = Array.from(e.dataTransfer?.files || []);
      const acceptedFiles = filterFiles(files, accept);

      if (acceptedFiles.length > 0) {
        onFilesDropped(acceptedFiles);
      }
    };

    // Use capture phase so these fire BEFORE React's synthetic event handlers can stopPropagation
    window.addEventListener('dragenter', handleWindowDragEnter, true);
    window.addEventListener('dragleave', handleWindowDragLeave, true);
    window.addEventListener('dragover', handleWindowDragOver, true);
    window.addEventListener('drop', handleWindowDrop, true);

    return () => {
      window.removeEventListener('dragenter', handleWindowDragEnter, true);
      window.removeEventListener('dragleave', handleWindowDragLeave, true);
      window.removeEventListener('dragover', handleWindowDragOver, true);
      window.removeEventListener('drop', handleWindowDrop, true);
    };
  }, [fullScreen, disabled, accept, onFilesDropped]);

  // Local drag handlers for non-fullscreen mode
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !fullScreen) {
      setIsDragOver(true);
    }
  }, [disabled, fullScreen]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!fullScreen) {
      setIsDragOver(false);
    }
  }, [fullScreen]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!fullScreen) {
      setIsDragOver(false);

      if (disabled) return;

      const files = Array.from(e.dataTransfer.files);
      const acceptedFiles = filterFiles(files, accept);

      if (acceptedFiles.length > 0) {
        onFilesDropped(acceptedFiles);
      }
    }
  }, [accept, disabled, fullScreen, onFilesDropped]);

  return (
    <div
      onDragOver={handleDragOver}
      onDragEnter={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={className}
    >
      {children}
      {isDragOver && !disabled && (
        <div className="fixed inset-0 bg-primary/90 flex items-center justify-center z-50 pointer-events-none">
          <div className="text-center">
            <svg className="w-20 h-20 mx-auto text-white mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <div className="text-white font-semibold text-2xl">
              Drop files anywhere
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function filterFiles(files: File[], accept: string): File[] {
  if (!accept) return files;

  const tokens = accept.split(',').map(t => t.trim());

  return files.filter(file =>
    tokens.some(token => {
      // Handle wildcards like "image/*"
      if (token.includes('*')) {
        const [type] = token.split('/');
        return file.type.startsWith(type + '/');
      }
      // Handle extensions like ".pdf", ".xlsx"
      if (token.startsWith('.')) {
        return file.name.toLowerCase().endsWith(token.toLowerCase());
      }
      // Handle exact MIME types
      return file.type === token;
    })
  );
}
