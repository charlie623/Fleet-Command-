'use client';

import { CalculatedTimes, formatTime } from '../lib/time-utils';
import { Stop } from '../lib/types';
import { cn } from '@/lib/utils';

interface RouteTimelineProps {
  times: CalculatedTimes;
  stops: Stop[];
  className?: string;
}

interface TimelineNode {
  label: string;
  time: string | null;
  type: 'leave' | 'stop' | 'return';
  stopNumber?: number;
}

export function RouteTimeline({ times, stops, className }: RouteTimelineProps) {
  const hasValidTimes = times.startTime && times.leaveTime;

  if (!hasValidTimes) {
    return null; // Don't show timeline without valid times
  }

  // Build timeline nodes
  const nodes: TimelineNode[] = [
    {
      label: 'Leave',
      time: formatTime(times.leaveTime),
      type: 'leave',
    },
  ];

  // Add stops with calculated times
  const validStops = stops.filter(s => s.company || s.address);
  validStops.forEach((_, index) => {
    // Use calculated stop times from time-utils
    const stopTime = times.stopTimes[index];

    nodes.push({
      label: `Stop ${index + 1}`,
      time: stopTime ? formatTime(stopTime) : null,
      type: 'stop',
      stopNumber: index + 1,
    });
  });

  // Add return
  nodes.push({
    label: 'Return',
    time: times.returnTime ? formatTime(times.returnTime) : null,
    type: 'return',
  });

  const getNodeColor = (type: TimelineNode['type']) => {
    switch (type) {
      case 'leave':
        return 'bg-warning border-warning';
      case 'stop':
        return 'bg-primary border-primary';
      case 'return':
        return 'bg-primary border-primary';
      default:
        return 'bg-muted-foreground border-muted-foreground';
    }
  };

  const getTextColor = (type: TimelineNode['type']) => {
    switch (type) {
      case 'leave':
        return 'text-warning';
      case 'stop':
        return 'text-primary';
      case 'return':
        return 'text-primary';
      default:
        return 'text-muted-foreground';
    }
  };

  // Calculate line inset based on node size (w-6 = 24px, half = 12px)
  const nodeSize = 24; // w-6 in pixels
  const lineInset = nodeSize / 2;

  return (
    <div className={cn('mb-6 px-6 py-4', className)}>
      <div className="relative">
        {/* Timeline line - thin, starts/ends inside first/last nodes */}
        <div
          className="absolute top-3 h-0.5 bg-border"
          style={{ left: `${lineInset}px`, right: `${lineInset}px` }}
        />

        {/* Nodes */}
        <div className="relative flex justify-between">
          {nodes.map((node, index) => (
            <div
              key={`${node.type}-${index}`}
              className="flex flex-col items-center"
              style={{ minWidth: '40px' }}
            >
              {/* Node circle - smaller (w-6 h-6), dark mode text is black */}
              <div
                className={cn(
                  'w-6 h-6 rounded-full border-2 flex items-center justify-center text-white dark:text-black text-xs font-bold z-10',
                  getNodeColor(node.type)
                )}
              >
                {node.type === 'stop' ? node.stopNumber : null}
                {node.type === 'leave' && (
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                )}
                {node.type === 'return' && (
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                )}
              </div>

              {/* Label */}
              <p className={cn(
                'text-xs font-medium mt-1',
                getTextColor(node.type)
              )}>
                {node.label}
              </p>

              {/* Time */}
              <p className="text-xs text-foreground">
                {node.time || '—'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
