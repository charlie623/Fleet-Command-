import { Vehicle, ServiceHistory } from "@/types/vehicle";
import { addDays, differenceInDays, format, parseISO } from "date-fns";

export interface Prediction {
    unitId: string;
    type: string;
    description: string;
    currentValue: number; // Miles or Hours
    lastServicedDate: string;
    dailyUsageRate: number; // Miles or Hours per Day
    nextServiceDueAt: number; // Odometer/Hour reading
    daysUntilDue: number;
    predictedDate: string;
    confidence: 'High' | 'Low' | 'None'; // Low if only 1 data point or erratic
}

export const SERVICE_LIMITS = {
    'Skid Loader': 500,
    'Truck': 10000,
    'Car': 5000,
    'Trailer': 999999, // Ignore or manual
    'UTV': 999999
};

export function getServiceLimit(vehicle: Vehicle): number {
    return SERVICE_LIMITS[vehicle.type as keyof typeof SERVICE_LIMITS] || 10000;
}

export function predictVehicleStats(vehicle: Vehicle, history: ServiceHistory[]): Prediction {
    // SKIP TRAILERS for Mileage Prediction
    if (vehicle.type === 'Trailer') {
        return {
            unitId: vehicle.unitId,
            type: vehicle.type,
            description: vehicle.description,
            currentValue: 0,
            lastServicedDate: vehicle.lastServicedDate || "N/A",
            dailyUsageRate: 0,
            nextServiceDueAt: 0,
            daysUntilDue: 9999, // Push to bottom
            predictedDate: "",
            confidence: 'None' as const
        };
    }

    const isSkid = vehicle.type === 'Skid Loader';
    const limit = SERVICE_LIMITS[vehicle.type as keyof typeof SERVICE_LIMITS] || 10000;
    const currentVal = isSkid ? vehicle.currentHours : vehicle.currentMiles;

    // 1. Calculate Next Service Target
    // Ensure we at least target the "next" interval above current, or just last + limit
    const lastServicedVal = isSkid ? vehicle.lastServicedHours : vehicle.lastServicedMiles;
    let nextServiceDueAt = 0;

    // Simple logic: Next multiple of limit? Or just Last + Limit?
    // Let's stick to Last + Limit for simplicity as it tracks specific intervals (e.g. Oil Change)
    // But if we missed one, we might want the NEXT one. 
    // For now, Last + Limit is safe.
    nextServiceDueAt = lastServicedVal + limit;

    // 2. Calculate Usage Rate
    // Get history for this vehicle sorted by date desc
    const vehicleHistory = history
        .filter(h => h.unitId === vehicle.unitId)
        .sort((a, b) => new Date(b.serviceDate).getTime() - new Date(a.serviceDate).getTime());

    let dailyRate = 0;
    let confidence: Prediction['confidence'] = 'None';

    if (vehicleHistory.length >= 2) {
        // Use the latest 2 points to determine CURRENT pace
        const latest = vehicleHistory[0];
        const previous = vehicleHistory[1]; // using 2nd latest, or maybe go further back if close?

        const latestDate = parseISO(latest.serviceDate);
        const prevDate = parseISO(previous.serviceDate);
        const daysDiff = differenceInDays(latestDate, prevDate);

        if (daysDiff > 0) {
            // Extract numbers from "10,500 mi" or "320 hrs" strings
            const latestRead = parseInt(latest.reading.replace(/\D/g, '')) || 0;
            const prevRead = parseInt(previous.reading.replace(/\D/g, '')) || 0;
            const valDiff = latestRead - prevRead;

            if (valDiff > 0) {
                dailyRate = valDiff / daysDiff;
                confidence = 'High';
            }
        }
    } else if (vehicleHistory.length === 1 && vehicle.registrationDate) {
        // Fallback: Usage since registration?
        // Might be inaccurate if bought used. Skip for now to be safe.
        // confidence = 'Low'; 
    }

    // 3. Predict Date with Advanced Scheduling 🧠
    let daysUntilDue = 999;
    let predictedDate = "";

    if (dailyRate > 0) {
        const remaining = nextServiceDueAt - currentVal;

        if (remaining <= 0) {
            // Overdue
            daysUntilDue = Math.floor(remaining / dailyRate);
            predictedDate = format(addDays(new Date(), daysUntilDue), 'yyyy-MM-dd');
        } else {
            // Future Prediction: Use Simulation for Skid Loaders
            if (isSkid) {
                const simulation = simulateUsage(remaining, dailyRate);
                daysUntilDue = simulation.days;
                predictedDate = format(simulation.date, 'yyyy-MM-dd');
            } else {
                // Standard linear projection for Trucks/Cars (for now)
                daysUntilDue = Math.ceil(remaining / dailyRate);
                predictedDate = format(addDays(new Date(), daysUntilDue), 'yyyy-MM-dd');
            }
        }
    }

    return {
        unitId: vehicle.unitId,
        type: vehicle.type,
        // ... rest of object
        description: vehicle.description,
        currentValue: currentVal,
        lastServicedDate: vehicle.lastServicedDate || "N/A",
        dailyUsageRate: parseFloat(dailyRate.toFixed(1)),
        nextServiceDueAt,
        daysUntilDue,
        predictedDate,
        confidence
    };
}

// --- Predictive Simulation Helpers ---

function isHoliday(date: Date): boolean {
    const month = date.getMonth(); // 0-11
    const d = date.getDate();
    // Simple fixed date holidays (Approximate for now)
    // New Year (Jan 1), Independence (July 4), Christmas (Dec 25), Veterans (Nov 11)
    if (month === 0 && d === 1) return true;
    if (month === 6 && d === 4) return true;
    if (month === 11 && d === 25) return true;
    if (month === 10 && d === 11) return true;

    // Floating holidays like Thanksgiving/Labor Day would need more logic, 
    // but this covers the fixed big ones.
    return false;
}

function getSeasonalFactor(date: Date): number {
    const month = date.getMonth(); // 0 = Jan, 1 = Feb
    // User Constraint: "Jan - Feb hardly zero hours"
    if (month === 0 || month === 1) return 0.1; // 10% capacity
    return 1.0;
}

function getWorkDayHours(date: Date): number {
    const day = date.getDay(); // 0 = Sun, 6 = Sat
    if (day === 0) return 0; // Sunday
    if (day === 6) return 4.5; // Saturday 7:30 - 12
    return 9.5; // Mon-Fri 7:30 - 5
}

function simulateUsage(remainingNeeded: number, observedDailyRate: number): { days: number, date: Date } {
    let accumulated = 0;
    let days = 0;
    let currentDate = new Date(); // Start Today

    // Safety break after 5 years (approx 1800 days) to prevent infinite loops
    while (accumulated < remainingNeeded && days < 1825) {
        days++;
        currentDate = addDays(currentDate, 1);

        // 1. Base Capacity
        let capacity = getWorkDayHours(currentDate);

        // 2. Holiday Check
        if (isHoliday(currentDate)) {
            capacity = 0;
        }

        // 3. Seasonal Factor
        const seasonality = getSeasonalFactor(currentDate);

        // 4. Usage Application
        // We use the OBSERVED rate as a "Intensity Multiplier" against the "Theoretical Capacity".
        // If observed rate is 5 hrs/day, and capacity is 9.5, we are running at ~50% intensity.
        // However, if we just add 'observedDailyRate', we ignore the schedule.
        // Better: standard model uses the Capacity * Seasonality.
        // Let's assume the machine runs at FULL CAPACITY during working hours if active?
        // No, observed rate is safer.
        // Let's scale Observed Rate by Seasonality only.
        // Actually, user gave specific hours. This implies he wants the MODEL to drive the prediction, not just history.
        // "Take in account... for model".
        // So we should likely use the Theoretical Capacity as the projection basis, 
        // perhaps blended with history?
        // Let's use the Theoretical Capacity modified by Seasonality as the "Projected Usage".

        const theoreticalDaily = capacity * seasonality;
        accumulated += theoreticalDaily;
    }

    return { days, date: currentDate };
}

export function calculatePredictions(vehicles: Vehicle[], history: ServiceHistory[]): Prediction[] {
    return vehicles
        .filter(v => v.status !== 'Sold' && v.status !== 'Wrecked' && v.status !== 'Inactive')
        .map(vehicle => predictVehicleStats(vehicle, history))
        .sort((a, b) => a.daysUntilDue - b.daysUntilDue); // Sort by most urgent
}
