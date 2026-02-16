'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { StopCard } from './StopCard';
import { Stop } from '../lib/types';
import { FavoritePreset } from '@/lib/data/dispatch-favorites';

interface SortableStopCardProps {
  stop: Stop;
  index: number;
  totalStops: number;
  favorites: FavoritePreset[];
  onUpdate: (field: keyof Stop, value: string) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onOpenMap: () => void;
  onSaveFavorite: (favorite: FavoritePreset) => void;
}

export function SortableStopCard({
  stop,
  index,
  totalStops,
  favorites,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  onOpenMap,
  onSaveFavorite,
}: SortableStopCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: stop.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 'auto',
  };

  return (
    <div ref={setNodeRef} style={style}>
      <StopCard
        stop={stop}
        index={index}
        totalStops={totalStops}
        favorites={favorites}
        onUpdate={onUpdate}
        onDelete={onDelete}
        onMoveUp={onMoveUp}
        onMoveDown={onMoveDown}
        onOpenMap={onOpenMap}
        onSaveFavorite={onSaveFavorite}
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
      />
    </div>
  );
}
