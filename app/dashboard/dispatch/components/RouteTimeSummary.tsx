'use client';

import { CalculatedTimes, formatTime } from '../lib/time-utils';
import { cn } from '@/lib/utils';

interface RouteTimeSummaryProps {
  times: CalculatedTimes;
  className?: string;
}

export function RouteTimeSummary({ times, className }: RouteTimeSummaryProps) {
  const hasValidTimes = times.startTime && times.leaveTime;

  if (!hasValidTimes) {
    return (
      <div className={cn('text-center py-2', className)}>
        <p className="text-sm text-muted-foreground">
          Enter a time for Stop 1 to see schedule
        </p>
      </div>
    );
  }

  return (
    <div className={cn('', className)}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        {/* Start Time (Pre-trip) */}
        <div className="bg-card border border-border rounded-lg p-3">
          <p className="text-xs text-muted-foreground font-medium mb-1">
            START TIME
          </p>
          <p className="text-xs text-muted-foreground mb-1">
            (Pre-trip)
          </p>
          <p className="text-lg font-bold text-foreground">
            {formatTime(times.startTime)}
          </p>
        </div>

        {/* Leave Time */}
        <div className="bg-card border border-border rounded-lg p-3 flex flex-col justify-center">
          <p className="text-xs text-muted-foreground font-medium mb-1">
            LEAVE FOR DELIVERY
          </p>
          <p className="text-xl font-bold text-foreground">
            {formatTime(times.leaveTime)}
          </p>
        </div>

        {/* First Stop */}
        <div className="bg-card border border-border rounded-lg p-3 flex flex-col justify-center">
          <p className="text-xs text-muted-foreground font-medium mb-1">
            FIRST STOP
          </p>
          <p className="text-lg font-bold text-foreground">
            {formatTime(times.firstStopTime)}
          </p>
        </div>

        {/* Return Time */}
        <div className="bg-card border border-border rounded-lg p-3">
          <p className="text-xs text-muted-foreground font-medium mb-1">
            EST. RETURN
          </p>
          <p className="text-xs text-muted-foreground mb-1">
            (to base)
          </p>
          <p className="text-lg font-bold text-foreground">
            {times.returnTime ? formatTime(times.returnTime) : '—'}
          </p>
        </div>
      </div>
    </div>
  );
}
