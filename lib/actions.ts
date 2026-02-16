"use server";

import { vehicleRepo } from "@/lib/api/vehicle-repo-mock";
import { Vehicle, ServiceHistory, WorkOrder } from "@/types/vehicle";
import { revalidatePath, unstable_noStore as noStore } from "next/cache";
import { randomUUID } from "crypto";

// Switch this to true when ready to use real sheets
// Switch this to true when ready to use real sheets
const USE_REAL_SHEETS = true;

// Lazy load the sheets repo to avoid errors if creds aren't there yet
async function getRepo() {
    if (USE_REAL_SHEETS) {
        try {
            const { googleSheetsRepo } = await import("./api/vehicle-repo-sheets");
            return googleSheetsRepo;
        } catch (error) {
            console.error("❌ Failed to import Sheets Repo, falling back to MOCK:", error);
            return vehicleRepo;
        }
    }
    return vehicleRepo;
}

// Simple In-Memory Cache to prevent Quota Limits
const CACHE_TTL = 60 * 1000; // 60 seconds
let vehicleCache: { data: Vehicle[], timestamp: number } | null = null;
let historyCache: { data: ServiceHistory[], timestamp: number } | null = null;

export async function getVehicles() {
    // Check Cache
    if (vehicleCache && (Date.now() - vehicleCache.timestamp < CACHE_TTL)) {
        return vehicleCache.data;
    }

    const repo = await getRepo();
    try {
        const data = await repo.getAll();

        // Set Cache
        vehicleCache = { data, timestamp: Date.now() };
        return data;
    } catch (error) {
        console.error("Failed to fetch vehicles from repo:", error);

        // Fallback to mock data if Sheets fails
        if (USE_REAL_SHEETS) {
            console.warn("⚠️ Falling back to Mock Data due to Sheets API error.");
            return await vehicleRepo.getAll();
        }
        throw error;
    }
}

export async function createVehicle(vehicle: Vehicle) {
    const repo = await getRepo();
    await repo.create(vehicle);
    vehicleCache = null; // Invalidate Cache
    revalidatePath("/");
    revalidatePath("/monitor");
}

export async function updateVehicle(vehicle: Vehicle) {
    const repo = await getRepo();
    await repo.update(vehicle);
    vehicleCache = null; // Invalidate Cache
    revalidatePath("/");
    revalidatePath("/monitor");
}

export async function deleteVehicle(row: number) {
    const repo = await getRepo();
    await repo.delete(row);
    vehicleCache = null; // Invalidate Cache
    revalidatePath("/");
    revalidatePath("/monitor");
}

export async function logServiceHistory(history: ServiceHistory) {
    const repo = await getRepo();
    await repo.logHistory(history);
    historyCache = null; // Invalidate Cache
    revalidatePath("/");
}

export async function getServiceHistory(unitId: string) {
    // We don't cache individual history fetches efficiently here without a map, 
    // but usually we fetch ALL history for the dashboard.
    const repo = await getRepo();
    return await repo.getHistory(unitId);
}



export async function getAllServiceHistory() {
    // Check Cache
    if (historyCache && (Date.now() - historyCache.timestamp < CACHE_TTL)) {
        return historyCache.data;
    }

    const repo = await getRepo();
    let data: ServiceHistory[] = [];
    if ('getAllHistory' in repo) {
        data = await (repo as any).getAllHistory();
    }

    // Set Cache
    historyCache = { data, timestamp: Date.now() };
    return data;
}

// --- Shop Schedule (Work Orders) ---

export async function getWorkOrders(includeCompleted: boolean = false): Promise<WorkOrder[]> {
    noStore(); // Opt out of static caching
    const repo = await getRepo();
    // Check if repo supports work orders (it does now)
    if ('getWorkOrders' in repo) {
        return await (repo as any).getWorkOrders(includeCompleted);
    }
    return [];
}

export async function createWorkOrder(unitId: string, task: string, dueDate: string, assignedTo?: string, mechanicNotes?: string) {
    const repo = await getRepo();
    if ('createWorkOrder' in repo) {
        const newOrder: WorkOrder = {
            id: randomUUID(),
            unitId,
            task,
            dueDate,
            createdAt: new Date().toISOString(),
            status: 'Pending',
            assignedTo: assignedTo || "",
            mechanicNotes: mechanicNotes || ""
        };
        try {
            await (repo as any).createWorkOrder(newOrder);
        } catch (error) {
            console.error("Repo.createWorkOrder failed:", error);
            throw new Error("Failed to persist work order completely: " + (error as Error).message);
        }
        revalidatePath("/dashboard/schedule");
    } else {
        console.error("Repo does NOT support createWorkOrder");
        throw new Error("Repository does not support creating work orders.");
    }
}

export async function updateWorkOrder(order: WorkOrder) {
    const repo = await getRepo();
    if ('updateWorkOrder' in repo) {
        await (repo as any).updateWorkOrder(order);
        revalidatePath("/dashboard/schedule");
    }
}

export async function deleteWorkOrder(row: number) {
    const repo = await getRepo();
    if ('deleteWorkOrder' in repo) {
        await (repo as any).deleteWorkOrder(row);
        revalidatePath("/dashboard/schedule");
    } else {
        throw new Error("Repository does not support deleting work orders.");
    }
}

export async function completeWorkOrder(id: string) {
    const repo = await getRepo();
    // Fetch to get details for log
    const orders = await getWorkOrders(true);
    const order = orders.find(o => o.id === id);

    if (order && 'updateWorkOrder' in repo) {
        // 1. Update Status
        await (repo as any).updateWorkOrder({ ...order, status: 'Completed' });

        // 2. AUTO-LOG to Service History
        await logServiceHistory({
            timestamp: new Date().toISOString(),
            unitId: order.unitId,
            serviceDate: new Date().toISOString().split('T')[0],
            reading: "N/A",
            notes: `[Work Order Completed] ${order.task}`,
            cost: 0
        });
    }
    revalidatePath("/dashboard/schedule");
    revalidatePath("/");
}

// --- Dispatch Logs ---

import { DispatchLog } from "@/types/vehicle";

export async function getDispatchLogs(): Promise<DispatchLog[]> {
    const repo = await getRepo();
    if ('getDispatchLogs' in repo) {
        return await (repo as any).getDispatchLogs();
    }
    return [];
}

export async function logDispatch(unitId: string, destination: string, distance: number) {
    const repo = await getRepo();
    if ('logDispatch' in repo) {
        const newLog: DispatchLog = {
            id: randomUUID(),
            unitId,
            destination,
            distance,
            date: new Date().toISOString(),
            status: 'Scheduled'
        };
        await (repo as any).logDispatch(newLog);
        revalidatePath("/dashboard/dispatch");
    }
}
export async function updateServiceHistory(entry: ServiceHistory) {
    const repo = await getRepo();
    if ('updateHistory' in repo) {
        await (repo as any).updateHistory(entry);
        revalidatePath("/");
        revalidatePath("/dashboard/service");
    }
}

export async function deleteServiceHistory(row: number) {
    try {
        const repo = await getRepo();
        if ('deleteHistory' in repo) {
            await (repo as any).deleteHistory(row);
            revalidatePath("/");
            revalidatePath("/dashboard/service");
        } else {
            console.warn("Repo does NOT support deleteHistory");
            throw new Error("Repository does not support deletion.");
        }
    } catch (e) {
        console.error("Server Action Error:", e);
        throw e;
    }
}

// --- Google Maps ---

import { getTripDistance } from "@/lib/api/google-maps";

export async function calculateTrip(origin: string, destination: string) {
    if (!origin) {
        // Default to "Shop" if no origin provided (Mock coordinates or address)
        origin = "123 Main St, Anytown, USA"; // Replace with actual shop address later
    }
    return await getTripDistance(origin, destination);
}
