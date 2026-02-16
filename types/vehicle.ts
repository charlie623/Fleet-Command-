export type VehicleType = 'Truck' | 'Trailer' | 'Car' | 'Skid Loader' | 'UTV';

export interface Vehicle {
    row?: number; // Row number in Google Sheet (1-based index)

    // Core Identity
    unitId: string;
    type: VehicleType;
    year: number;
    description: string;
    vin: string;
    gvw?: number;
    towingCapacity?: number; // Lbs
    hitchType?: 'Ball' | 'Pintle' | 'Gooseneck' | 'Fifth Wheel' | 'None';
    fuelType?: 'Gas' | 'Diesel' | 'Farm Diesel' | 'Electric' | 'Propane'; // New Field
    engineSize?: string; // New Field from VIN (e.g. 5.0L)
    compatibleTrailers?: string; // Comma-separated IDs "7, 11, 17"
    plate?: string;

    // Registration
    registrationDate?: string; // ISO Date String
    registrationExpiry?: string; // ISO Date String

    // Service Status
    lastServicedDate?: string; // ISO Date String
    lastServicedMiles: number;
    currentMiles: number;
    lastServicedHours: number;
    currentHours: number;

    // Notes
    serviceNotes?: string; // For form submission mainly

    // Decommission Status
    status?: 'Active' | 'Sold' | 'Wrecked' | 'Inactive'; // Default Active
    decommissionDate?: string;
    decommissionReason?: string;
}

export interface ServiceHistory {
    id?: string; // Optional for now
    row?: number; // Sheet row index
    timestamp: string;
    unitId: string;
    serviceDate: string;
    reading: string; // "10500 mi" or "320 hrs"
    notes: string;
    cost?: number;
    gallons?: number; // For Fuel Logs
    pricePerGallon?: number;
}

export interface WorkOrder {
    row?: number; // Sheet row index
    id: string;
    unitId: string;
    task: string;
    dueDate?: string;
    createdAt: string;
    status: 'Pending' | 'In Progress' | 'Waiting' | 'Completed';
    assignedTo?: string; // Mechanic Name
    mechanicNotes?: string;
}

export interface DispatchLog {
    id: string;
    unitId: string;
    destination: string;
    distance: number;
    date: string;
    status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export interface VehicleStatus {
    vehicle: Vehicle;
    isOverdue: boolean;
    isDueSoon: boolean;
    needsService: boolean;
    serviceDetail?: string; // e.g. "Due in 500 mi"
    serviceInterval?: string; // e.g. "X mi since Y mi"
    status: string;
    color: string;
    priority: number;
}
