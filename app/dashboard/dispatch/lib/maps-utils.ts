/**
 * Google Maps URL generation utilities for Dispatch app
 *
 * Ported from Python Dispatch.py map functions
 */

import { Stop } from './types';

/**
 * Home base address for Rusty Oak Nursery
 */
export const HOMEBASE = '1547 Marks Rd, Valley City, OH 44280';

/**
 * Generate a Google Maps directions URL for all stops in a route
 *
 * Creates a round-trip route: Homebase -> all stops -> Homebase
 *
 * @param stops - Array of stops with addresses
 * @returns Google Maps URL, or null if no valid addresses
 */
export function generateFullRouteUrl(stops: Stop[]): string | null {
  const addresses = stops
    .filter(s => s.address.trim())
    .map(s => s.address.trim());

  if (addresses.length === 0) return null;

  const origin = encodeURIComponent(HOMEBASE);
  const destination = encodeURIComponent(HOMEBASE); // Round trip back to base
  const waypoints = addresses.map(a => encodeURIComponent(a)).join('|');

  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&waypoints=${waypoints}&travelmode=driving`;
}

/**
 * Generate a Google Maps directions URL for a single leg of the route
 *
 * Used for the "Map Leg" button on each stop card
 *
 * @param fromAddress - Starting address (previous stop or homebase)
 * @param toAddress - Destination address
 * @returns Google Maps URL
 */
export function generateSingleLegUrl(fromAddress: string, toAddress: string): string {
  const origin = encodeURIComponent(fromAddress || HOMEBASE);
  const destination = encodeURIComponent(toAddress);

  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=driving`;
}

/**
 * Get the "from" address for a stop's map leg
 *
 * - Stop 0: from Homebase
 * - Stop N: from previous stop's address (or Homebase if no address)
 */
export function getMapLegOrigin(stops: Stop[], stopIndex: number): string {
  if (stopIndex === 0) {
    return HOMEBASE;
  }

  // Look for the previous stop with an address
  for (let i = stopIndex - 1; i >= 0; i--) {
    const prevAddress = stops[i].address.trim();
    if (prevAddress) {
      return prevAddress;
    }
  }

  return HOMEBASE;
}

/**
 * Open Google Maps in a new tab with the full route
 */
export function openFullRoute(stops: Stop[]): void {
  const url = generateFullRouteUrl(stops);
  if (url) {
    window.open(url, '_blank');
  }
}

/**
 * Open Google Maps in a new tab for a single leg
 */
export function openSingleLeg(stops: Stop[], stopIndex: number): void {
  const stop = stops[stopIndex];
  if (!stop?.address.trim()) return;

  const origin = getMapLegOrigin(stops, stopIndex);
  const url = generateSingleLegUrl(origin, stop.address);
  window.open(url, '_blank');
}
