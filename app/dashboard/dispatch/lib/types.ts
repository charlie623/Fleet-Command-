/**
 * Dispatch app types - Driver Information Sheets for delivery routes
 */

export type PaymentMethod =
  | 'Net 30'
  | 'COD (Check/Cash)'
  | 'Collect Payment'
  | 'Give Check'
  | 'Pre-Paid'
  | 'None';

export const PAYMENT_OPTIONS: PaymentMethod[] = [
  'Net 30',
  'COD (Check/Cash)',
  'Collect Payment',
  'Give Check',
  'Pre-Paid',
  'None',
];

/**
 * Payments that require highlighting (yellow background in PDF)
 * V16 update: "Give Check" now included
 */
export const HIGHLIGHT_PAYMENTS: PaymentMethod[] = [
  'COD (Check/Cash)',
  'Collect Payment',
  'Give Check',
];

export function isHighlightPayment(payment: PaymentMethod): boolean {
  return HIGHLIGHT_PAYMENTS.includes(payment);
}

/**
 * A single delivery stop
 */
export interface Stop {
  id: string;
  company: string;
  address: string;
  contact: string;
  phone: string;
  time: string;           // Flexible format: "8am", "8:30am", "0830"
  payment: PaymentMethod;
  notes: string;
}

/**
 * Create an empty stop with a unique ID
 */
export function createEmptyStop(): Stop {
  return {
    id: crypto.randomUUID(),
    company: '',
    address: '',
    contact: '',
    phone: '',
    time: '',
    payment: 'Net 30',
    notes: '',
  };
}

/**
 * Full dispatch route data
 */
export interface DispatchRoute {
  driver: string;
  truck: string;
  trailer: string;
  driveTime: string; // Minutes
  distance: string; // e.g. "145 mi"
  deliveryDate?: string; // YYYY-MM-DD
  /** Drive time in minutes between stops. legDriveTimes[i] = time from stop i to stop i+1 */
  legDriveTimes: number[];
  stops: Stop[];
}

/**
 * Create an empty route (starts with no stops to avoid hydration issues)
 * Use initializeRouteStops() on client to add initial stops
 */
export function createEmptyRoute(): DispatchRoute {
  return {
    driver: '',
    truck: '',
    trailer: 'None',
    driveTime: '',
    distance: '',
    deliveryDate: new Date().toISOString().split('T')[0], // Default to today
    legDriveTimes: [],
    stops: [],
  };
}

/**
 * Initialize a route with default stops (call on client-side only)
 */
export function initializeRouteStops(route: DispatchRoute, count: number = 3): DispatchRoute {
  if (route.stops.length > 0) return route;
  const stops = Array.from({ length: count }, () => createEmptyStop());
  return { ...route, stops };
}

/**
 * Stored route with metadata (for localStorage history)
 */
export interface StoredRoute {
  route: DispatchRoute;
  stopCount: number;
  // Drive sync status
  driveFileId?: string;
  driveFileName?: string;
  driveSavedAt?: string;
}

/**
 * Drive file info for dispatch routes
 */
export interface DriveRouteFileInfo {
  id: string;
  name: string;
  webViewLink: string;
  modifiedTime: string;
  createdTime: string;
  truck: string;          // Parsed from filename
  uploadedByEmail?: string;
}

/**
 * Parse truck number from filename (e.g., "Truck_101.pdf" -> "101")
 */
export function parseTruckFromFilename(filename: string): string | null {
  const match = filename.match(/Truck_([^_.]+)/i);
  return match ? match[1] : null;
}

/**
 * Generate filename for a dispatch route
 */
export function generateDispatchFilename(truck: string, ext: 'pdf' | 'json'): string {
  const safeTruck = truck.replace(/\s+/g, '_').trim() || 'Unassigned';
  return `Truck_${safeTruck}.${ext}`;
}

/**
 * Bilingual labels for PDF generation (English/Spanish)
 */
export const LABELS = {
  sheetTitle: 'DRIVER INFORMATION SHEET / HOJA DE INFORMACION',
  date: 'Date / Fecha',
  driver: 'Driver / Conductor',
  truck: 'Truck / Camion',
  trailer: 'Trailer / Remolque',
  stop: 'STOP / PARADA',
  company: 'Company / Empresa',
  contact: 'Contact / Contacto',
  phone: 'Phone / Telefono',
  address: 'Address / Direccion',
  time: 'Time / Hora',
  payment: 'Payment / Pago',
  instructions: 'Special Instructions / Instrucciones',
  itemsAccounted: 'ALL ITEMS ACCOUNTED FOR? / ARTICULOS CONTABILIZADOS?',
  arrival: 'Arrival / Llegada: _______',
  leave: 'Leave / Salida: _______',
  initial: 'Initial: ______',
  footerWarn: 'AFTER DELIVERIES: CHECK PACKET FOR PICKUP LIST',
  footerWarnEs: 'DESPUES DE ENTREGAS: REVISE LA LISTA DE RECOGIDA',
  callForInstructions: 'CALL CHAD OR CHARLIE FOR INSTRUCTIONS',
  startTime: 'START TIME (Pre-trip)',
  leaveTime: 'LEAVE FOR DELIVERY',
  returnTime: 'EST. RETURN TO BASE',
} as const;
