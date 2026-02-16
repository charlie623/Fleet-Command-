import { Vehicle, VehicleStatus } from "@/types/vehicle";
import { differenceInDays, isPast, isToday, parseISO } from "date-fns";
import { getServiceLimit } from "@/lib/predictive-maintenance";

const WARNING_DAYS = 30;

// Manual Compatibility Matrix (Truck Unit ID -> List of Allowed Trailer Unit IDs)
export const MANUAL_TOWING_COMPATIBILITY: Record<string, string[]> = {
    "4": ["7", "11", "17"],
    "5": ["7", "11", "17"],
    "13": ["15", "16", "20", "21", "22", "23", "24", "25"],
    "14": ["17"],
    "15": [], // S-10
    "17": ["15", "16", "24", "25"],
    "18": ["15", "16", "20", "21", "24", "25"],
    "20": [], // Escape
    "21": ["15", "16", "20", "21", "24", "25"], // Isuzu Box
    "22": [], // Water Truck
    "23": [], // Dump Truck
    "24": ["15", "16", "20", "21", "24", "25"], // Isuzu Box
    "25": ["15", "16", "20", "21", "24", "25"], // Mercedes
    "26": ["15", "16", "20", "21", "22", "23", "24", "25"] // K5500
};

export function getDisplayUnitId(vehicle: Vehicle): string {
    let prefix = '';
    switch (vehicle.type) {
        case 'Truck': prefix = 'T'; break;
        case 'Trailer': prefix = 'TR'; break;
        case 'Car': prefix = 'C'; break;
        case 'Skid Loader': prefix = 'SL'; break;
        case 'UTV': prefix = 'U'; break; // Added UTV support
        default: prefix = 'V'; break;
    }
    if (vehicle.unitId.toUpperCase().startsWith(prefix)) return vehicle.unitId.toUpperCase();
    return `${prefix}-${vehicle.unitId}`;
}

export function calculateFleetStatus(vehicle: Vehicle): VehicleStatus {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let isOverdue = false;
    let isDueSoon = false;

    // Registration Logic
    if (vehicle.registrationExpiry) {
        const expiry = parseISO(vehicle.registrationExpiry);
        const daysLeft = differenceInDays(expiry, today);

        if (daysLeft <= 0) {
            isOverdue = true;
        } else if (daysLeft <= WARNING_DAYS) {
            isDueSoon = true;
        }
    }

    // Service Logic
    let needsService = false;
    let serviceDetail = "";
    let serviceInterval = "";

    const LIMIT = getServiceLimit(vehicle);

    if (vehicle.type === 'Skid Loader') {
        const WARNING_THRESHOLD = 50;
        const hoursSince = vehicle.currentHours - vehicle.lastServicedHours;
        const remaining = LIMIT - hoursSince;

        serviceInterval = `${hoursSince.toLocaleString()} hrs since ${vehicle.lastServicedHours.toLocaleString()} hrs`;

        if (remaining <= WARNING_THRESHOLD) {
            needsService = true;
            if (remaining < 0) {
                serviceDetail = `Overdue by ${Math.abs(remaining)} hrs`;
            } else {
                serviceDetail = `Due in ${remaining} hrs`;
            }
        }
    } else {
        // Truck / Car / Trailer
        const WARNING_THRESHOLD = 750;
        const milesSince = vehicle.currentMiles - vehicle.lastServicedMiles;
        const remaining = LIMIT - milesSince;

        serviceInterval = `${milesSince.toLocaleString()} mi since ${vehicle.lastServicedMiles.toLocaleString()} mi`;

        // Only checking service for motorized vehicles usually, but adhering to legacy
        if (remaining <= WARNING_THRESHOLD) {
            needsService = true;
            if (remaining < 0) {
                serviceDetail = `Overdue by ${Math.abs(remaining).toLocaleString()} mi`;
            } else {
                serviceDetail = `Due in ${remaining.toLocaleString()} mi`;
            }
        }
    }

    // Determine Status, Color, and Priority
    let statusLabel = "Active";
    let colorClass = "text-green-500";
    let priority = 0; // Lower is better

    if (vehicle.status === 'Inactive') {
        statusLabel = "Inactive";
        colorClass = "text-gray-500";
        priority = -1;
    } else if (isOverdue) {
        statusLabel = "Overdue";
        colorClass = "text-red-500";
        priority = 10;
    } else if (isDueSoon) {
        statusLabel = "Due Soon";
        colorClass = "text-yellow-500";
        priority = 5;
    } else if (needsService) {
        statusLabel = "Service Needed";
        colorClass = "text-blue-500";
        priority = 3;
    }

    return {
        vehicle,
        isOverdue,
        isDueSoon,
        needsService,
        serviceDetail, // e.g., "Due in 500 mi"
        serviceInterval, // e.g., "7,927 mi since 244,477 mi"
        status: statusLabel,
        color: colorClass,
        priority
    };
}

export function checkTowingCompatibility(truck: Vehicle, item: Vehicle): { isCompatible: boolean, issues: string[] } {
    const issues: string[] = [];
    let isCompatible = true;

    // 1. Manual Override Check (If defined in matrix, strict adherence?)
    // Actually, let's use the matrix as a helper, but not a hard blocker if not found (unless user wants strict)
    // For now, let's rely on Weight/Hitch + Matrix as a "Green Light"

    // Matrix Check
    const digits = truck.unitId.replace(/\D/g, '');
    const truckNum = parseInt(digits || "0").toString();
    const itemDigits = item.unitId.replace(/\D/g, '');
    const itemNum = parseInt(itemDigits || "0").toString();

    if (MANUAL_TOWING_COMPATIBILITY[truckNum]) {
        const allowed = MANUAL_TOWING_COMPATIBILITY[truckNum];
        // STRICT MODE: If truck has a defined list, ONLY allow those items.
        if (allowed.includes(itemNum)) {
            return { isCompatible: true, issues: [] };
        } else {
            return { isCompatible: false, issues: ["Not in approved trailer list for this truck"] };
        }
    }

    // Weight Check
    const capacity = truck.towingCapacity || 0;
    const weight = item.gvw || 0;

    if (weight > 0 && capacity > 0 && weight > capacity) {
        isCompatible = false;
        issues.push(`Overweight: ${weight.toLocaleString()} lbs > ${capacity.toLocaleString()} lbs Cap`);
    }

    // Hitch Check
    if (truck.hitchType && item.hitchType && truck.hitchType !== 'None' && item.hitchType !== 'None') {
        if (truck.hitchType !== item.hitchType) {
            isCompatible = false;
            issues.push(`Hitch Mismatch: Truck has ${truck.hitchType}, Item needs ${item.hitchType}`);
        }
    }

    return { isCompatible, issues };
}

export function getCompatibleTrailers(truck: Vehicle, allVehicles: Vehicle[]): Vehicle[] {
    return allVehicles.filter(v => {
        // Must be a towable type
        if (!['Trailer', 'Skid Loader', 'UTV'].includes(v.type)) return false;

        const { isCompatible } = checkTowingCompatibility(truck, v);
        return isCompatible;
    });
}
