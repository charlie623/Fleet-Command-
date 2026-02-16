'use client';

import { Button } from '@/components/ui/Button';
import SlideOutPanel from '@/components/ui/SlideOutPanel';
import { StoredRouteWithMeta } from '../hooks/useDispatchHistory';
import { DispatchRoute } from '../lib/types';
import { Trash2, Truck, Clock, User } from 'lucide-react';

interface DispatchHistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  drafts: StoredRouteWithMeta[];
  onLoadDraft: (route: DispatchRoute) => void;
  onDeleteDraft: (id: string) => void;
  onClearAllDrafts: () => void;
}

export function DispatchHistoryPanel({
  isOpen,
  onClose,
  drafts,
  onLoadDraft,
  onDeleteDraft,
  onClearAllDrafts,
}: DispatchHistoryPanelProps) {
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <SlideOutPanel
      isOpen={isOpen}
      onClose={onClose}
      title="Saved Drafts"
      count={drafts.length || undefined}
    >
      <div className="flex flex-col h-full">
        {/* Header actions */}
        {drafts.length > 0 && (
          <div className="px-4 py-3 border-b border-border">
            <Button
              variant="subtle"
              size="sm"
              onClick={onClearAllDrafts}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Clear All Drafts
            </Button>
          </div>
        )}

        {/* Draft list */}
        <div className="flex-1 overflow-y-auto">
          {drafts.length === 0 ? (
            <div className="px-4 py-8 text-center text-muted-foreground">
              <p className="text-sm">No saved drafts</p>
              <p className="text-xs mt-1">Routes are auto-saved as you work</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {drafts.map((draft) => (
                <DraftItem
                  key={draft.id}
                  draft={draft}
                  onLoad={() => {
                    onLoadDraft(draft.route);
                    onClose();
                  }}
                  onDelete={() => onDeleteDraft(draft.id)}
                  formatDate={formatDate}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </SlideOutPanel>
  );
}

interface DraftItemProps {
  draft: StoredRouteWithMeta;
  onLoad: () => void;
  onDelete: () => void;
  formatDate: (dateStr: string) => string;
}

function DraftItem({ draft, onLoad, onDelete, formatDate }: DraftItemProps) {
  const { route, stopCount, createdAt } = draft;

  // Get display info
  const truckDisplay = route.truck || 'No Truck';
  const driverDisplay = route.driver || 'No Driver';
  const firstCompany = route.stops.find(s => s.company)?.company || 'No stops';

  return (
    <div className="px-4 py-3 hover:bg-muted/50 transition-colors">
      <div className="flex items-start justify-between gap-3">
        {/* Main content - clickable */}
        <button
          onClick={onLoad}
          className="flex-1 text-left"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Truck className="w-4 h-4 text-primary" />
            <span>{truckDisplay}</span>
          </div>

          <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <User className="w-3 h-3" />
              {driverDisplay}
            </span>
            <span>{stopCount} stop{stopCount !== 1 ? 's' : ''}</span>
          </div>

          <div className="mt-1 text-xs text-muted-foreground truncate">
            {firstCompany}
          </div>

          <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            {formatDate(createdAt)}
          </div>
        </button>

        {/* Delete button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors"
          title="Delete draft"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
