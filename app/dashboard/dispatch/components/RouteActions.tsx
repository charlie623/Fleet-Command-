'use client';

import { Button } from '@/components/ui/Button';
import { Eye, Map } from 'lucide-react';

// Google Drive logo SVG component
function GoogleDriveLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg">
      <path d="M6.6 66.85l3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H1.2c0 1.55.4 3.1 1.2 4.5l4.2 9.35z" fill="#0066da"/>
      <path d="M43.65 25L29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3L1.2 52.35c-.8 1.4-1.2 2.95-1.2 4.5h27.5l16.15-31.85z" fill="#00ac47"/>
      <path d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.9L73.55 76.8z" fill="#ea4335"/>
      <path d="M43.65 25L57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2L43.65 25z" fill="#00832d"/>
      <path d="M59.9 53H27.5l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2L59.9 53z" fill="#2684fc"/>
      <path d="M73.4 26.5L57.4 1.2C56.05.4 54.5 0 52.9 0h-9.25l27.95 53h15.7c0-1.55-.4-3.1-1.2-4.5L73.4 26.5z" fill="#ffba00"/>
    </svg>
  );
}
import { cn } from '@/lib/utils';

interface RouteActionsProps {
  onGeneratePdf: () => void;
  onOpenMaps: () => void;
  onSaveToDrive: () => void;
  hasStops: boolean;
  hasValidRoute: boolean;
  isGeneratingPdf?: boolean;
  isSaving?: boolean;
  className?: string;
}

export function RouteActions({
  onGeneratePdf,
  onOpenMaps,
  onSaveToDrive,
  hasStops,
  hasValidRoute,
  isGeneratingPdf,
  isSaving,
  className,
}: RouteActionsProps) {
  return (
    <div className={cn('flex flex-wrap gap-3', className)}>
      <Button
        onClick={onGeneratePdf}
        disabled={!hasStops || isGeneratingPdf}
        className="flex-1"
      >
        <Eye className="w-4 h-4" />
        {isGeneratingPdf ? 'Generating...' : 'Preview PDF'}
      </Button>

      <Button
        variant="outline"
        onClick={onOpenMaps}
        disabled={!hasValidRoute}
        className="flex-1"
      >
        <Map className="w-4 h-4" />
        Open in Maps
      </Button>

      <Button
        variant="outline"
        onClick={onSaveToDrive}
        disabled={!hasStops || isSaving}
        className="flex-1"
      >
        <GoogleDriveLogo className="w-4 h-4" />
        {isSaving ? 'Saving...' : 'Save to Drive'}
      </Button>
    </div>
  );
}
