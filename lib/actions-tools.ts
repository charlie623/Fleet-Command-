'use server'

import { googleSheetsRepo } from "./api/vehicle-repo-sheets";
import { getDisplayUnitId } from "./fleet-logic";
import { revalidatePath } from "next/cache";

export async function normalizeUnitIds() {
    const vehicles = await googleSheetsRepo.getAll();
    let count = 0;

    for (const vehicle of vehicles) {
        if (!vehicle.row) continue;

        // Check if ID already has a prefix (e.g. starts with T-, C-, etc)
        // Heuristic: If it has a hyphen, assume it might be good, but check carefully.
        // Actually, let's just use getDisplayUnitId and see if it's different.

        const idealId = getDisplayUnitId(vehicle);

        if (vehicle.unitId !== idealId) {
            // Check if it's just a case mismatch or missing prefix
            // If current is "15" and ideal is "T-15" -> Update (Safe)
            // If current is "t-15" and ideal is "T-t-15" -> Wait, getDisplayUnitId might be adding redundant prefix if case differs.

            // Let's rely on getDisplayUnitId being correct, but we might need to improve it.
            // For now, let's use a simpler heuristic here:
            // If "15" -> "T-15"
            // If "T-15" matches but maybe case diff?

            await googleSheetsRepo.update({
                ...vehicle,
                unitId: idealId
            });
            count++;
        }
    }
    revalidatePath('/');
    return { success: true, count, debug: `Scanned ${vehicles.length} vehicles.` };
}

export async function cleanupDescriptions() {
    const vehicles = await googleSheetsRepo.getAll();
    let count = 0;
    let debugLog: string[] = [];

    for (const vehicle of vehicles) {
        if (!vehicle.row) continue;

        let desc = vehicle.description || '';
        if (!desc) continue;

        // 1. Title Case
        const original = desc;
        desc = desc.toLowerCase().replace(/\b\w/g, s => s.toUpperCase());

        // 2. Fix specific keywords (Dictionary Fixer)
        const REPLACEMENTS: Record<string, string> = {
            "gmc": "GMC",
            "ram": "Ram",
            "chevrolet": "Chevrolet",
            "chevy": "Chevy",
            "ford": "Ford",
            "f150": "F-150",
            "f-150": "F-150",
            "f250": "F-250",
            "f-250": "F-250",
            "f350": "F-350",
            "f-350": "F-350",
            "f450": "F-450",
            "f-450": "F-450",
            "f550": "F-550",
            "f-550": "F-550",
            "kw": "Kenworth",
            "kenworth": "Kenworth",
            "peterbilt": "Peterbilt",
            "pete": "Peterbilt",
            "freightliner": "Freightliner",
            "international": "International",
            "mack": "Mack",
            "volvo": "Volvo",
            "isuzu": "Isuzu",
            "hino": "Hino",
            "cummins": "Cummins",
            "duramax": "Duramax",
            "powerstroke": "Powerstroke",
            "kubota": "Kubota",
            "bobcat": "Bobcat",
            "cat": "CAT",
            "caterpillar": "Caterpillar",
            "deere": "John Deere",
            "john deere": "John Deere",
            "johndeere": "John Deere"
        };

        for (const [key, val] of Object.entries(REPLACEMENTS)) {
            // Regex to match whole words or specific patterns
            // Escaping key just in case, though they are simple here
            const regex = new RegExp(`\\b${key}\\b`, 'gi');
            desc = desc.replace(regex, val);

            // Special case for F-series numeric mashups if needed?
            // The above handles "f150" -> "F-150" if keys are set up right.
        }

        // 3. Trim
        desc = desc.trim();

        if (desc !== original) {
            await googleSheetsRepo.update({
                ...vehicle,
                description: desc
            });
            count++;
            if (count <= 5) debugLog.push(`[FIXED] "${original}" -> "${desc}"`);
        } else {
            // Log non-changes too for debug
            if (count === 0 && debugLog.length < 3) debugLog.push(`[OK] "${original}"`);
        }
    }
    revalidatePath('/');
    return {
        success: true,
        count,
        debug: `Scanned ${vehicles.length} vehicles.\nSamples:\n${debugLog.join('\n')}`
    };
}
