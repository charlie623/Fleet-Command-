'use client';

import { Input } from '@/components/ui/Input';
import { FormLabel } from '@/components/ui/FormLabel';
import { Button } from '@/components/ui/Button';
import { CompanySearchInput } from './CompanySearchInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Stop, PaymentMethod, PAYMENT_OPTIONS, isHighlightPayment } from '../lib/types';
import { getSortedNurseries, NurseryPreset } from '@/lib/data/nurseries';
import { FavoritePreset } from '@/lib/data/dispatch-favorites';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { GripVertical, X, ChevronUp, ChevronDown, MapPin, Star, MessageSquare } from 'lucide-react';
import React, { useState } from 'react';
import { TimePicker } from './TimePicker';
import { parseTime, formatTime } from '../lib/time-utils';

interface StopCardProps {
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
  isDragging?: boolean;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

export function StopCard({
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
  isDragging,
  dragHandleProps,
}: StopCardProps) {
  const nurseries = getSortedNurseries();
  const [notesExpanded, setNotesExpanded] = useState(!!stop.notes.trim());

  const handleNurserySelect = (nursery: NurseryPreset) => {
    onUpdate('company', nursery.name);
    onUpdate('address', nursery.address);
    onUpdate('phone', nursery.phone);
  };

  const handleFavoriteSelect = (favorite: FavoritePreset) => {
    onUpdate('company', favorite.name);
    onUpdate('address', favorite.address);
    onUpdate('phone', favorite.phone);
  };

  const handleSaveFavorite = () => {
    if (!stop.company.trim()) return;
    onSaveFavorite({
      name: stop.company.trim(),
      address: stop.address.trim(),
      phone: stop.phone.trim(),
    });
  };

  const canSaveFavorite = stop.company.trim().length > 0;
  const isPaymentHighlighted = isHighlightPayment(stop.payment);

  return (
    <div
      className={cn(
        'bg-card border rounded-lg overflow-hidden transition-shadow',
        isDragging ? 'shadow-lg border-primary' : 'border-border',
        isPaymentHighlighted && 'border-warning-300'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-muted/30 border-b border-border">
        <div className="flex items-center gap-3">
          {/* Drag handle */}
          <div
            {...dragHandleProps}
            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground transition-colors"
          >
            <GripVertical className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold ring-1 ring-primary/20">
              {index + 1}
            </span>
            <span className="font-semibold text-sm text-foreground">STOP</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onMoveUp}
                disabled={index === 0}
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Move up</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onMoveDown}
                disabled={index === totalStops - 1}
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Move down</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onOpenMap}
                disabled={!stop.address.trim()}
                className="p-1.5 rounded-md text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <MapPin className="w-4 h-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Open in Maps</TooltipContent>
          </Tooltip>
          <button
            onClick={onDelete}
            disabled={totalStops <= 1}
            title="Delete stop"
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed ml-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Form */}
      <div className="p-4 space-y-4">
        {/* Row 1: Company + Nursery + Favorites/Star */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="col-span-2">
            <FormLabel htmlFor={`company-${stop.id}`} className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Company</FormLabel>
            <CompanySearchInput
              id={`company-${stop.id}`}
              value={stop.company}
              onChange={(value) => onUpdate('company', value)}
              placeholder="Company name"
            />
          </div>
          <div>
            <FormLabel className="invisible hidden sm:block text-xs uppercase tracking-wider text-muted-foreground font-semibold">Nursery</FormLabel>
            <Select onValueChange={(name: string) => {
              const nursery = nurseries.find(n => n.name === name);
              if (nursery) handleNurserySelect(nursery);
            }}>
              <SelectTrigger className="w-full bg-background/50 border-input/50 focus:bg-background transition-colors">
                <SelectValue placeholder="Nursery..." />
              </SelectTrigger>
              <SelectContent>
                {nurseries.map((n) => (
                  <SelectItem key={n.name} value={n.name}>
                    {n.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0">
            <FormLabel className="invisible hidden sm:block text-xs uppercase tracking-wider text-muted-foreground font-semibold">Favorites</FormLabel>
            <div className="flex gap-2">
              <Select onValueChange={(name: string) => {
                const favorite = favorites.find(f => f.name === name);
                if (favorite) handleFavoriteSelect(favorite);
              }}>
                <SelectTrigger className="flex-1 min-w-0 overflow-hidden bg-background/50 border-input/50 focus:bg-background transition-colors">
                  <SelectValue placeholder="Favorites..." />
                </SelectTrigger>
                <SelectContent>
                  {favorites.map((f) => (
                    <SelectItem key={f.name} value={f.name}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="secondary"
                size="icon"
                onClick={handleSaveFavorite}
                disabled={!canSaveFavorite}
                title="Save current stop as favorite"
                className="bg-muted hover:bg-muted/80 text-foreground border border-input/50"
              >
                <Star className="w-4 h-4 text-amber-500 fill-amber-500/20" />
              </Button>
            </div>
          </div>
        </div>

        {/* Row 2: Address + Phone */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="col-span-2 sm:col-span-3">
            <FormLabel htmlFor={`address-${stop.id}`} className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Address</FormLabel>
            <Input
              id={`address-${stop.id}`}
              value={stop.address}
              onChange={(e) => onUpdate('address', e.target.value)}
              placeholder="Full address"
              className="bg-background/50 border-input/50 focus:bg-background transition-colors"
            />
          </div>
          <div>
            <FormLabel htmlFor={`phone-${stop.id}`} className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Phone</FormLabel>
            <Input
              id={`phone-${stop.id}`}
              value={stop.phone}
              onChange={(e) => onUpdate('phone', e.target.value)}
              placeholder="Phone"
              className="bg-background/50 border-input/50 focus:bg-background transition-colors"
            />
          </div>
        </div>

        {/* Row 3: Time + Payment + Contact + Special Instructions trigger */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div>
            <FormLabel htmlFor={`time-${stop.id}`} className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Time</FormLabel>
            <div className="flex gap-1">
              <Input
                id={`time-${stop.id}`}
                value={stop.time}
                onChange={(e) => onUpdate('time', e.target.value)}
                onBlur={() => {
                  const parsed = parseTime(stop.time);
                  if (parsed) {
                    onUpdate('time', formatTime(parsed));
                  }
                }}
                placeholder="8am"
                className="bg-background/50 border-input/50 focus:bg-background transition-colors"
              />
              <TimePicker
                value={stop.time}
                onChange={(time) => onUpdate('time', time)}
              />
            </div>
          </div>
          <div>
            <FormLabel htmlFor={`payment-${stop.id}`} className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Payment</FormLabel>
            <Select
              value={stop.payment}
              onValueChange={(value: string) => onUpdate('payment', value)}
            >
              <SelectTrigger
                className={cn(
                  'w-full bg-background/50 border-input/50 focus:bg-background transition-colors',
                  isPaymentHighlighted && 'border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:border-amber-500/50 dark:text-amber-200'
                )}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <FormLabel htmlFor={`contact-${stop.id}`}>Contact</FormLabel>
            <Input
              id={`contact-${stop.id}`}
              value={stop.contact}
              onChange={(e) => onUpdate('contact', e.target.value)}
              placeholder="Name"
            />
          </div>
          <div>
            <FormLabel className="invisible hidden sm:block">Notes</FormLabel>
            <button
              type="button"
              onClick={() => setNotesExpanded(!notesExpanded)}
              className={cn(
                'w-full h-9 flex items-center justify-center gap-2 px-3 text-sm border rounded-md transition-colors',
                stop.notes.trim()
                  ? 'border-primary bg-primary/10 text-primary hover:bg-primary/20'
                  : 'border-dashed border-input text-muted-foreground hover:border-primary/50 hover:bg-muted/50'
              )}
            >
              <MessageSquare className="w-4 h-4 flex-shrink-0" />
              <span className="hidden sm:inline truncate">
                {stop.notes.trim() ? 'Instructions' : 'Add notes...'}
              </span>
            </button>
          </div>
        </div>

        {/* Row 4: Special Instructions - Expanded */}
        {notesExpanded && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <FormLabel htmlFor={`notes-${stop.id}`}>Special Instructions</FormLabel>
              <button
                type="button"
                onClick={() => setNotesExpanded(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Collapse
              </button>
            </div>
            <textarea
              id={`notes-${stop.id}`}
              value={stop.notes}
              onChange={(e) => onUpdate('notes', e.target.value)}
              placeholder="Delivery instructions, gate codes, etc."
              className="w-full h-16 px-3 py-2 text-sm border border-input rounded-md bg-card focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] resize-none"
              autoFocus
            />
          </div>
        )}
      </div>
    </div>
  );
}
