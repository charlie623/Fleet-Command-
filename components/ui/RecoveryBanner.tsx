'use client';

import React from 'react';

interface RecoveryBannerProps {
  /** Description of what's being recovered (e.g., "Acme Corp - 15 items") */
  description: string;
  /** When the draft was saved (ISO timestamp) */
  savedAt: string;
  onRestore: () => void;
  onDiscard: () => void;
}

function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;

  return date.toLocaleDateString();
}

export default function RecoveryBanner({
  description,
  savedAt,
  onRestore,
  onDiscard,
}: RecoveryBannerProps) {
  const relativeTime = formatRelativeTime(savedAt);

  return (
    <div className="bg-info-50 border border-info-200 rounded-lg p-4 mb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-info-600 mt-0.5 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <p className="text-sm font-medium text-info-900">
              You have an unsaved draft from {relativeTime}
            </p>
            <p className="text-sm text-info-700">{description}</p>
          </div>
        </div>
        <div className="flex gap-2 sm:flex-shrink-0">
          <button
            onClick={onDiscard}
            className="px-3 py-1.5 text-sm font-medium text-info-700 hover:text-info-800 hover:bg-info-100 rounded-lg transition-colors"
          >
            Discard
          </button>
          <button
            onClick={onRestore}
            className="px-3 py-1.5 text-sm font-medium bg-info text-info-foreground hover:bg-info-700 rounded-lg transition-colors"
          >
            Restore
          </button>
        </div>
      </div>
    </div>
  );
}
