'use client';

import { useState } from 'react';
import { Clock } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface TimePickerProps {
  value: string;
  onChange: (time: string) => void;
  disabled?: boolean;
}

// Generate time slots in 15-minute increments
function generateTimeSlots(startHour: number, endHour: number): string[] {
  const slots: string[] = [];
  for (let hour = startHour; hour <= endHour; hour++) {
    for (let minute = 0; minute < 60; minute += 15) {
      const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      const ampm = hour < 12 ? 'AM' : 'PM';
      const minuteStr = minute.toString().padStart(2, '0');
      slots.push(`${displayHour}:${minuteStr} ${ampm}`);
    }
  }
  return slots;
}

// AM slots: 6:00 AM - 11:45 AM
const AM_SLOTS = generateTimeSlots(6, 11);
// PM slots: 12:00 PM - 6:00 PM
const PM_SLOTS = generateTimeSlots(12, 18);

export function TimePicker({ value, onChange, disabled }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');

  const slots = period === 'AM' ? AM_SLOTS : PM_SLOTS;

  const handleSelect = (time: string) => {
    onChange(time);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className={cn(
            'flex items-center justify-center h-9 w-9 shrink-0 text-muted-foreground transition-colors',
            'hover:text-primary focus-visible:text-primary focus-visible:outline-none',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <Clock className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0 overflow-hidden">
        {/* AM/PM Toggle */}
        <div className="flex border-b">
          <button
            type="button"
            onClick={() => setPeriod('AM')}
            className={cn(
              'flex-1 px-4 py-2 text-sm font-medium transition-colors',
              period === 'AM'
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-muted'
            )}
          >
            AM
          </button>
          <button
            type="button"
            onClick={() => setPeriod('PM')}
            className={cn(
              'flex-1 px-4 py-2 text-sm font-medium transition-colors',
              period === 'PM'
                ? 'bg-primary text-primary-foreground'
                : 'hover:bg-muted'
            )}
          >
            PM
          </button>
        </div>

        {/* Time Grid */}
        <div className="grid grid-cols-4 gap-1 p-2 max-h-48 overflow-y-auto">
          {slots.map((time) => (
            <button
              key={time}
              type="button"
              onClick={() => handleSelect(time)}
              className={cn(
                'px-2 py-1.5 text-xs rounded transition-colors',
                value === time
                  ? 'bg-primary text-primary-foreground'
                  : 'hover:bg-muted'
              )}
            >
              {time}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
