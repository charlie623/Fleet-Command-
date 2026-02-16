import { Vehicle, ServiceHistory, WorkOrder, DispatchLog } from "@/types/vehicle";
import { google } from "googleapis";
import { GoogleAuth } from "google-auth-library";
import path from "path";

// Auth
const auth = new GoogleAuth({
    keyFile: path.join(process.cwd(), "credentials.json"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

const sheets = google.sheets({ version: "v4", auth });

// Configuration
const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID || "1XUBBQS-ju5lLhNmYlEQJftzcoM-TLEXK-sL4LWfZtjY";
const VEHICLE_RANGE = "Vehicles!A:U"; // Renamed from Sheet1
const HISTORY_RANGE = "'Service History'!A:H"; // Expanded to H for cost/gallons/etc
const WORK_ORDER_RANGE = "'Work Orders'!A:H"; // Expanded to H for notes/assignedTo
const DISPATCH_LOGS_RANGE = "'Dispatch Logs'!A:F";

import { parse, isValid, format } from "date-fns";

function parseDate(dateStr: string): string {
    if (!dateStr) return "";

    // Check if "M/d/yyyy" or "MM/dd/yyyy"
    let parsed = parse(dateStr, "M/d/yyyy", new Date());
    if (isValid(parsed)) return format(parsed, 'yyyy-MM-dd');

    // Check if "M/d/yyyy H:mm:ss" (Timestamp column style)
    parsed = parse(dateStr, "M/d/yyyy HH:mm:ss", new Date());
    if (isValid(parsed)) return format(parsed, 'yyyy-MM-dd');

    // Maybe it's already ISO? ("yyyy-MM-dd")
    parsed = parse(dateStr, "yyyy-MM-dd", new Date());
    if (isValid(parsed)) return format(parsed, 'yyyy-MM-dd');

    // Fallback: Return original and hope logic handles it or it's empty
    return dateStr;
}

function parseNumber(val: string | undefined): number {
    if (!val) return 0;
    // Remove all non-digits (commas, text like 'lbs', etc)
    const clean = val.replace(/\D/g, '');
    return clean ? parseInt(clean) : 0;
}

function mapRowToVehicle(row: string[], rowIndex: number): Vehicle {
    const rawYear = row[3];
    const year = rawYear ? parseInt(rawYear) : 2024;

    return {
        unitId: row[1] || "",
        type: (row[2] as "Truck" | "Trailer" | "Car" | "Skid Loader" | "UTV") || "Truck",
        year: year,
        description: row[4] || "",
        vin: row[5] || "",
        gvw: parseNumber(row[6]),
        plate: row[7] || "",
        registrationDate: parseDate(row[8]),
        registrationExpiry: parseDate(row[9]),
        lastServicedDate: parseDate(row[10]),
        lastServicedMiles: parseNumber(row[11]),
        currentMiles: parseNumber(row[12]),
        lastServicedHours: parseNumber(row[13]),
        currentHours: parseNumber(row[14]),
        serviceNotes: "",
        row: rowIndex + 1,
        status: (row[15] as "Active" | "Inactive" | "Sold" | "Wrecked") || "Active",
        decommissionDate: row[16] || "",
        decommissionReason: row[17] || "",
        towingCapacity: parseNumber(row[18]),
        hitchType: (row[19] as any) || "None",
        compatibleTrailers: row[20] || ""
    };
}

export const googleSheetsRepo = {
    // ... [Existing Vehicle Methods: getAll, create, update, delete] ...

    async getAll(): Promise<Vehicle[]> {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: VEHICLE_RANGE,
        });

        const rows = response.data.values;
        if (!rows || rows.length === 0) return [];

        // Skip Header Row (Index 0)
        return rows.slice(1).map((row, idx) => mapRowToVehicle(row, idx + 1));
    },

    async create(vehicle: Vehicle): Promise<void> {
        const values = [[
            new Date().toISOString(), // Timestamp
            vehicle.unitId,
            vehicle.type,
            vehicle.year || new Date().getFullYear(),
            vehicle.description,
            vehicle.vin,
            vehicle.gvw || "",
            vehicle.plate,
            vehicle.registrationDate || "",
            vehicle.registrationExpiry || "",
            vehicle.lastServicedDate,
            vehicle.lastServicedMiles,
            vehicle.currentMiles,
            vehicle.lastServicedHours,
            vehicle.currentHours,
            // New Columns
            "Active", // Default status
            "",
            "",
            vehicle.towingCapacity || "",
            vehicle.hitchType || "",
            vehicle.compatibleTrailers || ""
        ]];

        await sheets.spreadsheets.values.append({
            spreadsheetId: SPREADSHEET_ID,
            range: VEHICLE_RANGE,
            valueInputOption: "USER_ENTERED",
            requestBody: { values },
        });
    },

    async update(vehicle: Vehicle): Promise<void> {
        if (!vehicle.row) throw new Error("Cannot update vehicle without Row ID");

        // We update columns A-U. Note: 'Vehicles' tab is used now.
        const range = `Vehicles!A${vehicle.row}:U${vehicle.row}`;

        const values = [[
            new Date().toISOString(), // Update timestamp on save
            vehicle.unitId,
            vehicle.type,
            vehicle.year || "",
            vehicle.description,
            vehicle.vin,
            vehicle.gvw || "",
            vehicle.plate,
            vehicle.registrationDate || "",
            vehicle.registrationExpiry || "",
            vehicle.lastServicedDate,
            vehicle.lastServicedMiles,
            vehicle.currentMiles,
            vehicle.lastServicedHours,
            vehicle.currentHours,
            // New Columns
            vehicle.status || "Active",
            vehicle.decommissionDate || "",
            vehicle.decommissionReason || "",
            vehicle.towingCapacity || "",
            vehicle.hitchType || "",
            vehicle.compatibleTrailers || ""
        ]];

        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range,
            valueInputOption: "USER_ENTERED",
            requestBody: { values },
        });
    },

    async delete(row: number): Promise<void> {
        // 1. Get Sheet ID for "Vehicles" dynamically
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
        const sheet = meta.data.sheets?.find(s => s.properties?.title === "Vehicles");
        const sheetId = sheet?.properties?.sheetId;

        if (sheetId === undefined) throw new Error("Vehicles sheet not found");

        await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SPREADSHEET_ID,
            requestBody: {
                requests: [{
                    deleteDimension: {
                        range: {
                            sheetId: sheetId,
                            dimension: "ROWS",
                            startIndex: row - 1,
                            endIndex: row
                        }
                    }
                }]
            }
        });
    },

    // ... [History Methods: logHistory, getHistory, deleteHistory, getAllHistory] ...

    async logHistory(entry: ServiceHistory): Promise<void> {
        // console.log("Saving History Entry:", entry);
        const values = [[
            entry.timestamp,
            entry.unitId,
            entry.serviceDate,
            entry.reading,
            entry.notes,
            entry.cost?.toString() || "",
            entry.gallons?.toString() || "",
            entry.pricePerGallon?.toString() || ""
        ]];

        try {
            // 1. Append to History Sheet
            await sheets.spreadsheets.values.append({
                spreadsheetId: SPREADSHEET_ID,
                range: HISTORY_RANGE,
                valueInputOption: "USER_ENTERED",
                requestBody: { values },
            });
            // console.log("History saved successfully.");

            // 2. Odometer Reconciliation (Update Vehicle)
            if (entry.unitId && entry.reading) {
                const newMiles = parseNumber(entry.reading);
                if (newMiles > 0) {
                    const allVehicles = await this.getAll();
                    const vehicle = allVehicles.find(v => v.unitId === entry.unitId);

                    if (vehicle && vehicle.row) {
                        const updatedVehicle = { ...vehicle };
                        let hasChange = false;

                        // Feature 1: "Smart Odometer" (Forward Only)
                        // If this reading is higher than what we think the truck has, update it.
                        // (Even if it's an old service record, if the mileage is higher, our currentMiles is wrong)
                        if (newMiles > (vehicle.currentMiles || 0)) {
                            updatedVehicle.currentMiles = newMiles;
                            hasChange = true;
                        }

                        // Feature 2: Update "Last Service" stats
                        // Only update if this service record is NEWER than what we have.
                        const newDate = parseDate(entry.serviceDate);
                        const existingDate = parseDate(vehicle.lastServicedDate || "1970-01-01");

                        if (newDate >= existingDate) {
                            updatedVehicle.lastServicedDate = entry.serviceDate;
                            updatedVehicle.lastServicedMiles = newMiles;
                            hasChange = true;
                        }

                        if (hasChange) {
                            await this.update(updatedVehicle);
                            // console.log(`Reconciled odometer for ${vehicle.unitId}: ${newMiles} mi`);
                        }
                    }
                }
            }

        } catch (e) {
            console.error("Failed to save history:", e);
        }
    },

    async updateHistory(entry: ServiceHistory): Promise<void> {
        if (!entry.row) throw new Error("Cannot update history without Row ID");

        const range = `'Service History'!A${entry.row}:H${entry.row}`;
        const values = [[
            entry.timestamp,
            entry.unitId,
            entry.serviceDate,
            entry.reading,
            entry.notes,
            entry.cost?.toString() || "",
            entry.gallons?.toString() || "",
            entry.pricePerGallon?.toString() || ""
        ]];

        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range,
            valueInputOption: "USER_ENTERED",
            requestBody: { values },
        });
    },

    async getHistory(unitId: string): Promise<ServiceHistory[]> {
        // console.log(`Fetching history for UnitId: "${unitId}"`);
        try {
            const response = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: HISTORY_RANGE,
            });

            const rows = response.data.values;
            if (!rows || rows.length === 0) return [];

            return rows
                .map((r, i) => ({ r, i }))
                .filter(obj => obj.r[1]?.toString().trim() === unitId)
                .map(obj => ({
                    row: obj.i + 1,
                    timestamp: obj.r[0],
                    unitId: obj.r[1],
                    serviceDate: obj.r[2],
                    reading: obj.r[3],
                    notes: obj.r[4],
                    cost: obj.r[5] ? parseFloat(obj.r[5].replace(/[^0-9.-]+/g, "")) : undefined,
                    gallons: obj.r[6] ? parseFloat(obj.r[6].replace(/[^0-9.-]+/g, "")) : undefined,
                    pricePerGallon: obj.r[7] ? parseFloat(obj.r[7].replace(/[^0-9.-]+/g, "")) : undefined
                }));

        } catch (e) {
            console.error("Error fetching history:", e);
            return [];
        }
    },

    async deleteHistory(row: number): Promise<void> {
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
        const sheet = meta.data.sheets?.find(s => s.properties?.title === "Service History");
        const sheetId = sheet?.properties?.sheetId;

        if (sheetId === undefined) throw new Error("Service History sheet not found");

        await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SPREADSHEET_ID,
            requestBody: {
                requests: [{
                    deleteDimension: {
                        range: {
                            sheetId: sheetId,
                            dimension: "ROWS",
                            startIndex: row - 1,
                            endIndex: row
                        }
                    }
                }]
            }
        });
    },

    async getAllHistory(): Promise<ServiceHistory[]> {
        try {
            const response = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: HISTORY_RANGE,
            });

            const rows = response.data.values;
            if (!rows || rows.length === 0) return [];

            return rows.map((r, i) => ({
                row: i + 1,
                timestamp: r[0],
                unitId: r[1],
                serviceDate: r[2],
                reading: r[3],
                notes: r[4],
                cost: r[5] ? parseFloat(r[5].replace(/[^0-9.-]+/g, "")) : undefined
            }));
        } catch (e) {
            console.error("Error fetching all history:", e);
            return [];
        }
    },

    // --- WORK ORDERS ---

    async getWorkOrders(includeCompleted: boolean = false): Promise<WorkOrder[]> {
        // console.log("Sheets Repo: Fetching Work Orders...", WORK_ORDER_RANGE);
        try {
            const response = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: WORK_ORDER_RANGE,
            });

            const rows = response.data.values;
            if (!rows || rows.length === 0) {
                // console.log("Sheets Repo: No work orders found (empty response).");
                return [];
            }

            // Schema: ID | UnitID | Task | Due Date | Created At | Status | AssignedTo | MechanicNotes
            const workOrders = rows.map((r, i) => ({
                row: i + 1,
                id: r[0],
                unitId: r[1],
                task: r[2],
                dueDate: r[3],
                createdAt: r[4],
                status: r[5] as "Pending" | "In Progress" | "Completed",
                assignedTo: r[6] || "",
                mechanicNotes: r[7] || ""
            }));

            console.log(`Sheets Repo: Fetched ${workOrders.length} orders. Sample:`, workOrders[0]);

            if (includeCompleted) return workOrders;
            return workOrders.filter(o => o.status !== 'Completed');

        } catch (e) {
            console.error("Error fetching work orders:", e);
            return [];
        }
    },

    async createWorkOrder(order: WorkOrder): Promise<void> {
        const values = [[
            order.id,
            order.unitId,
            order.task,
            order.dueDate,
            order.createdAt,
            order.status,
            order.assignedTo || "",
            order.mechanicNotes || ""
        ]];

        // console.log("Sheets Repo: Appending to", WORK_ORDER_RANGE, JSON.stringify(values));

        try {
            const res = await sheets.spreadsheets.values.append({
                spreadsheetId: SPREADSHEET_ID,
                range: WORK_ORDER_RANGE,
                valueInputOption: "USER_ENTERED",
                requestBody: { values },
            });
            // console.log("Sheets Repo: Append Result:", res.status, res.statusText, res.data.updates);
        } catch (e: any) { // Type as any to access message
            console.error("Sheets Repo: Append Failed Error:", e.message);
            if (e.response) {
                console.error("Sheets Repo: API Error Details:", JSON.stringify(e.response.data));
            }
            throw e;
        }
    },

    async updateWorkOrder(order: WorkOrder): Promise<void> {
        if (!order.row) throw new Error("Cannot update order without Row ID");

        const range = `'Work Orders'!A${order.row}:H${order.row}`;
        const values = [[
            order.id,
            order.unitId,
            order.task,
            order.dueDate,
            order.createdAt,
            order.status,
            order.assignedTo || "",
            order.mechanicNotes || ""
        ]];

        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range,
            valueInputOption: "USER_ENTERED",
            requestBody: { values },
        });
    },

    async deleteWorkOrder(row: number): Promise<void> {
        const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
        const sheet = meta.data.sheets?.find(s => s.properties?.title === "Work Orders");
        const sheetId = sheet?.properties?.sheetId;

        if (sheetId === undefined) throw new Error("Work Orders sheet not found");

        await sheets.spreadsheets.batchUpdate({
            spreadsheetId: SPREADSHEET_ID,
            requestBody: {
                requests: [{
                    deleteDimension: {
                        range: {
                            sheetId: sheetId,
                            dimension: "ROWS",
                            startIndex: row - 1,
                            endIndex: row
                        }
                    }
                }]
            }
        });
    },

    // --- DISPATCH LOGS ---

    async getDispatchLogs(): Promise<DispatchLog[]> {
        try {
            const response = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: DISPATCH_LOGS_RANGE,
            });

            const rows = response.data.values;
            if (!rows || rows.length === 0) return [];

            // Schema: ID | UnitID | Destination | Distance | Date | Status
            return rows.map((r) => ({
                id: r[0],
                unitId: r[1],
                destination: r[2],
                distance: parseFloat(r[3] || '0'),
                date: r[4],
                status: r[5] as 'Scheduled' | 'Completed' | 'Cancelled'
            }));

        } catch (e) {
            console.error("Error fetching dispatch logs:", e);
            return [];
        }
    },

    async logDispatch(log: DispatchLog): Promise<void> {
        const values = [[
            log.id,
            log.unitId,
            log.destination,
            log.distance.toString(),
            log.date,
            log.status
        ]];

        await sheets.spreadsheets.values.append({
            spreadsheetId: SPREADSHEET_ID,
            range: DISPATCH_LOGS_RANGE,
            valueInputOption: "USER_ENTERED",
            requestBody: { values },
        });
    },

    async incrementVehicleMileage(unitId: string, additionalMiles: number): Promise<void> {
        if (additionalMiles <= 0) return;

        const allVehicles = await this.getAll();
        const vehicle = allVehicles.find(v => v.unitId === unitId);

        if (vehicle && vehicle.row) {
            const currentMiles = vehicle.currentMiles || 0;
            const newTotal = currentMiles + additionalMiles;

            // Update only columns needed? We need to update the whole row or just specific cells.
            // update() method expects a full object and rewrites the row.

            const updatedVehicle = {
                ...vehicle,
                currentMiles: newTotal,
                // Optionally update lastServicedMiles if we wanted relative tracking, but NO, that resets service interval
            };

            await this.update(updatedVehicle);
            // console.log(`Incremented mileage for ${unitId}: ${currentMiles} -> ${newTotal} (+${additionalMiles})`);
        }
    }
};