/**
 * Time parsing and calculation utilities for Dispatch app
 *
 * Ported from Python Dispatch.py parse_smart_time() and time calculations
 */

import { Stop } from './types';

/**
 * Parse flexible time input to a Date object (today's date with parsed time)
 *
 * Supports formats:
 * - "8am", "8pm", "8a", "8p" (hour with am/pm or a/p)
 * - "8:30am", "8:30pm", "8:30a", "8:30p" (hour:minute with am/pm or a/p)
 * - "0830", "1430" (military/24-hour without colon)
 * - "14:30" (24-hour with colon)
 * - "830", "815" (3-digit shorthand: hour + minutes, assumes AM)
 * - "8" (bare hour, assumes AM)
 *
 * @param input - User's time input string
 * @returns Date object with today's date and parsed time, or null if unparseable
 */
export function parseTime(input: string): Date | null {
  if (!input) return null;

  const cleaned = input.toLowerCase().trim().replace(/\s+/g, '');

  // Try formats in order

  // Format: "8am", "8pm", "8a", "8p" (hour with meridiem)
  let match = cleaned.match(/^(\d{1,2})(a|am|p|pm)$/);
  if (match) {
    let hour = parseInt(match[1], 10);
    const isPM = match[2].startsWith('p');
    if (isPM && hour !== 12) hour += 12;
    if (!isPM && hour === 12) hour = 0;
    return createTimeToday(hour, 0);
  }

  // Format: "8:30am", "8:30pm", "8:30a", "8:30p" (hour:minute with meridiem)
  match = cleaned.match(/^(\d{1,2}):(\d{2})(a|am|p|pm)$/);
  if (match) {
    let hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    const isPM = match[3].startsWith('p');
    if (isPM && hour !== 12) hour += 12;
    if (!isPM && hour === 12) hour = 0;
    return createTimeToday(hour, minute);
  }

  // Format: "14:30" (24-hour with colon)
  match = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (match) {
    const hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return createTimeToday(hour, minute);
    }
  }

  // Format: "0830" or "1430" (4-digit military time)
  match = cleaned.match(/^(\d{2})(\d{2})$/);
  if (match) {
    const hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      return createTimeToday(hour, minute);
    }
  }

  // Format: "830" or "815" (3-digit shorthand, hour + minutes)
  // First digit is hour (1-9), last 2 are minutes
  match = cleaned.match(/^(\d)(\d{2})$/);
  if (match) {
    const hour = parseInt(match[1], 10);
    const minute = parseInt(match[2], 10);
    if (hour >= 1 && hour <= 9 && minute >= 0 && minute <= 59) {
      return createTimeToday(hour, minute);
    }
  }

  // Format: bare digit "8" (assumes AM, 1-12 only)
  if (/^\d{1,2}$/.test(cleaned)) {
    const hour = parseInt(cleaned, 10);
    if (hour >= 1 && hour <= 12) {
      return createTimeToday(hour, 0);
    }
  }

  return null;
}

/**
 * Create a Date object for today with the given hour and minute
 */
function createTimeToday(hour: number, minute: number): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hour, minute, 0, 0);
}

/**
 * Format a Date object as a display string (e.g., "8:30 AM")
 */
export function formatTime(date: Date | null): string {
  if (!date) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Round time to nearest 15 minutes
 * (From Python V16: round_time_15)
 *
 * Rounds UP if >= 8 minutes past the quarter hour, otherwise DOWN
 * Example: 8:07 -> 8:00, 8:08 -> 8:15, 8:22 -> 8:15, 8:23 -> 8:30
 */
export function roundTime15(date: Date): Date {
  const result = new Date(date);
  const minutes = result.getMinutes();
  let roundedMinutes = Math.floor(minutes / 15) * 15;

  // Round up if >= 8 minutes past the quarter hour
  if (minutes % 15 >= 8) {
    roundedMinutes += 15;
  }

  // Handle overflow BEFORE setting minutes to avoid double-increment
  // (setMinutes(60) auto-rolls to next hour, so we'd add +1 twice)
  if (roundedMinutes >= 60) {
    result.setHours(result.getHours() + 1);
    result.setMinutes(0, 0, 0);
  } else {
    result.setMinutes(roundedMinutes, 0, 0);
  }

  return result;
}

/**
 * Calculate the time to leave base for delivery
 * (First stop time minus drive time)
 */
export function calculateLeaveTime(firstStopTime: Date, driveTimeMinutes: number): Date {
  const rawResult = new Date(firstStopTime.getTime() - driveTimeMinutes * 60 * 1000);
  return roundTime15(rawResult);
}

/**
 * Calculate start time (pre-trip inspection)
 * (Leave time minus 15 minutes)
 */
export function calculateStartTime(leaveTime: Date): Date {
  return roundTime15(new Date(leaveTime.getTime() - 15 * 60 * 1000));
}

/**
 * Calculate estimated return time to base
 *
 * Formula:
 * - Drive time to first stop
 * - 60 minutes per stop for unloading
 * - Actual drive time between stops (from API)
 * - Drive time back (same as to first stop)
 *
 * @param stops - Array of stops
 * @param driveTimeMinutes - Drive time to first stop (also used for return)
 * @param legDriveTimes - Drive times between stops (from API)
 * @returns Estimated return time, or null if can't calculate
 */
export function calculateReturnTime(
  stops: Stop[],
  driveTimeMinutes: number,
  legDriveTimes: number[] = []
): Date | null {
  const validStops = stops.filter(s => s.company || s.address);
  if (validStops.length === 0) return null;

  // Parse first stop time
  const firstStopTime = parseTime(validStops[0].time);
  if (!firstStopTime) return null;

  const stopCount = validStops.length;

  // Sum up drive times between stops
  let betweenStopsDriveTime = 0;
  for (let i = 0; i < stopCount - 1; i++) {
    // Use actual drive time if available, otherwise estimate 0 (no fallback)
    betweenStopsDriveTime += legDriveTimes[i] || 0;
  }

  // Calculate total time:
  // - Drive to first stop: driveTime
  // - Time per stop: 60 min each
  // - Actual drive time between stops
  // - Drive back: driveTime
  const totalMinutes =
    driveTimeMinutes +                              // Drive to first stop
    (TIME_ASSUMPTIONS.MINUTES_PER_STOP * stopCount) + // Time at each stop
    betweenStopsDriveTime +                         // Actual drive between stops
    driveTimeMinutes;                               // Drive back

  // Leave time = first stop time - drive time
  const leaveTime = calculateLeaveTime(firstStopTime, driveTimeMinutes);

  // Return time = leave time + total trip duration
  return new Date(leaveTime.getTime() + totalMinutes * 60 * 1000);
}

/**
 * Time assumptions (from Python Dispatch.py)
 */
export const TIME_ASSUMPTIONS = {
  MINUTES_PER_STOP: 60,      // Time for unloading at each stop
  PRE_TRIP_MINUTES: 15,      // Pre-trip inspection time
};

/**
 * Get all calculated times for a route
 */
export interface CalculatedTimes {
  firstStopTime: Date | null;
  leaveTime: Date | null;
  startTime: Date | null;
  returnTime: Date | null;
  /** Estimated arrival time at each stop (index matches valid stops) */
  stopTimes: Date[];
}

export function calculateRouteTimes(
  stops: Stop[],
  driveTimeMinutes: number,
  legDriveTimes: number[] = []
): CalculatedTimes {
  const validStops = stops.filter(s => s.company || s.address);

  if (validStops.length === 0 || !validStops[0].time) {
    return {
      firstStopTime: null,
      leaveTime: null,
      startTime: null,
      returnTime: null,
      stopTimes: [],
    };
  }

  const firstStopTime = parseTime(validStops[0].time);
  if (!firstStopTime) {
    return {
      firstStopTime: null,
      leaveTime: null,
      startTime: null,
      returnTime: null,
      stopTimes: [],
    };
  }

  const leaveTime = calculateLeaveTime(firstStopTime, driveTimeMinutes);
  const startTime = calculateStartTime(leaveTime);
  const rawReturnTime = calculateReturnTime(stops, driveTimeMinutes, legDriveTimes);
  const returnTime = rawReturnTime ? roundTime15(rawReturnTime) : null;

  // Calculate estimated arrival time at each stop (rounded to 15 min)
  const stopTimes: Date[] = [roundTime15(firstStopTime)];
  for (let i = 1; i < validStops.length; i++) {
    // Each subsequent stop = previous stop + time at stop + actual drive time
    const prevTime = stopTimes[i - 1];
    const driveToNext = legDriveTimes[i - 1] || 0; // Time from stop i-1 to stop i
    const nextTime = new Date(
      prevTime.getTime() +
      (TIME_ASSUMPTIONS.MINUTES_PER_STOP + driveToNext) * 60 * 1000
    );
    stopTimes.push(roundTime15(nextTime));
  }

  return {
    firstStopTime,
    leaveTime,
    startTime,
    returnTime,
    stopTimes,
  };
}
