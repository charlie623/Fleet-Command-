import { NextRequest, NextResponse } from 'next/server';

/**
 * Home base address for Rusty Oak Nursery
 */
const HOMEBASE = '1547 Marks Rd, Valley City, OH 44280';

/**
 * Calculate drive time using Google Maps Distance Matrix API
 *
 * POST /api/dispatch/drive-time
 * Body: { destination: string } - calculates from home base
 * Body: { origin: string, destination: string } - calculates between two addresses
 * Response: { minutes: number, formatted: string } or { error: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { origin, destination } = body;

    if (!destination || typeof destination !== 'string') {
      return NextResponse.json(
        { error: 'Destination address is required' },
        { status: 400 }
      );
    }

    // Use home base if no origin specified
    const originAddress = origin && typeof origin === 'string' ? origin : HOMEBASE;

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    if (!apiKey) {
      // If no API key, return empty (no default)
      console.warn('GOOGLE_MAPS_API_KEY not set');
      return NextResponse.json({ minutes: null, error: 'API key not configured' });
    }

    // Call Google Maps Distance Matrix API
    const params = new URLSearchParams({
      origins: originAddress,
      destinations: destination,
      mode: 'driving',
      key: apiKey,
    });

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/distancematrix/json?${params}`
    );

    if (!response.ok) {
      throw new Error(`Google Maps API error: ${response.status}`);
    }

    const data = await response.json();

    // Check for API errors
    if (data.status !== 'OK') {
      console.error('Distance Matrix API error:', data.status, data.error_message);
      return NextResponse.json(
        { error: `Google Maps API error: ${data.status}` },
        { status: 500 }
      );
    }

    // Extract duration from response
    const element = data.rows?.[0]?.elements?.[0];

    if (!element || element.status !== 'OK') {
      return NextResponse.json(
        { error: 'Could not calculate route to destination' },
        { status: 400 }
      );
    }

    const durationSeconds = element.duration.value;
    const minutes = Math.round(durationSeconds / 60);
    const formatted = element.duration.text;

    return NextResponse.json({
      minutes,
      formatted,
      distance: element.distance?.text,
    });
  } catch (error) {
    console.error('Drive time calculation error:', error);
    return NextResponse.json(
      { error: 'Failed to calculate drive time' },
      { status: 500 }
    );
  }
}
