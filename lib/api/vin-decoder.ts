
export interface VinData {
    year: string;
    make: string;
    model: string;
    type: string;
    fuelType?: string;
    engineSize?: string; // Displacement (Liters)
    gvw?: string; // Gross Vehicle Weight Rating
}

export async function decodeVin(vin: string): Promise<VinData | null> {
    if (!vin || vin.length < 17) return null;

    try {
        const response = await fetch(`https://vpic.nhtsa.dot.gov/api/vehicles/decodevin/${vin}?format=json`);
        const data = await response.json();

        if (!data.Results) return null;

        const getVal = (id: number) => {
            const item = data.Results.find((r: any) => r.VariableId === id);
            return item ? item.Value : null;
        };

        // Variable IDs from NHTSA vPIC List:
        // 26: Make, 28: Model, 29: Model Year, 39: Vehicle Type, 
        // 24: Fuel Type - Primary, 11: Engine Displacement (L), 25: GVWR

        const year = getVal(29);
        const make = getVal(26);
        const model = getVal(28);
        const type = getVal(39);
        const fuel = getVal(24);
        const disp = getVal(11);
        const gvwr = getVal(25);

        if (!year || !make || !model) return null;

        return {
            year,
            make,
            model,
            type: mapType(type),
            fuelType: fuel,
            engineSize: disp ? `${disp}L` : undefined,
            gvw: parseGvw(gvwr)
        };

    } catch (e) {
        console.error("VIN Decode Failed", e);
        return null;
    }
}

function parseGvw(gvwString: string): string | undefined {
    if (!gvwString) return undefined;

    // Example: "Class 4: 14,001 - 16,000 lb (6,351 - 7,257 kg)"
    // Strategy: Look for the highest number before "lb"

    // 1. Remove everything after "lb" to ignore kg
    const lbsPart = gvwString.split('lb')[0];

    // 2. Find all number groups (e.g. "14,001", "16,000")
    const matches = lbsPart.match(/[\d,]+/g);

    if (matches && matches.length > 0) {
        // Return the last number found (usually the upper limit)
        // clean comma: "16,000" -> "16000"
        return matches[matches.length - 1].replace(/,/g, '');
    }

    return undefined;
}

function mapType(nhtsaType: string): string {
    if (!nhtsaType) return 'Truck';
    const t = nhtsaType.toLowerCase();
    if (t.includes('trailer')) return 'Trailer';
    if (t.includes('truck')) return 'Truck';
    if (t.includes('passenger') || t.includes('car') || t.includes('mpv')) return 'Car';
    return 'Truck'; // Default
}
