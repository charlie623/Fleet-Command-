import { Vehicle, ServiceHistory } from "@/types/vehicle";

export const MOCK_VEHICLES: Vehicle[] = [
    {
        row: 2,
        unitId: "TR-101",
        type: "Truck",
        year: 2018,
        description: "Ford F-150 XL",
        vin: "1FTEW1C...",
        gvw: 6500,
        plate: "ABC-123",
        registrationExpiry: "2024-01-15", // Expired
        lastServicedMiles: 45000,
        currentMiles: 56000, // 11k diff -> Needs Service (High Priority)
        lastServicedHours: 0,
        currentHours: 0
    },
    {
        row: 3,
        unitId: "TR-102",
        type: "Truck",
        year: 2020,
        description: "Chevy Silverado",
        vin: "3GNEK12...",
        gvw: 7000,
        plate: "XYZ-789",
        registrationExpiry: "2026-06-30", // OK
        lastServicedMiles: 20000,
        currentMiles: 28000, // 8k diff -> OK (Limit 10k)
        lastServicedHours: 0,
        currentHours: 0
    },
    {
        row: 4,
        unitId: "SK-55",
        type: "Skid Loader",
        year: 2019,
        description: "Bobcat S650",
        vin: "B3K...",
        gvw: 8000,
        plate: "",
        registrationExpiry: "", // No reg for skid?
        lastServicedMiles: 0,
        currentMiles: 0,
        lastServicedHours: 1200,
        currentHours: 1680 // 480hr diff -> Due soon (Limit 500, warning at 50 remaining) -> 20 remaining -> Warning
    },
    {
        row: 5,
        unitId: "TR-205",
        type: "Truck",
        year: 2022,
        description: "Ford F-250",
        vin: "1FD...",
        gvw: 10000,
        plate: "WORK-01",
        registrationExpiry: "2026-03-01", // Due Soon (if today is Feb)
        lastServicedMiles: 5000,
        currentMiles: 14500, // 9500 diff -> Due Soon (Limit 10k, warning at 750 remaining) -> 500 remaining -> Warning
        lastServicedHours: 0,
        currentHours: 0
    }
];

export const MOCK_HISTORY: ServiceHistory[] = [
    {
        timestamp: "2024-01-01T10:00:00Z",
        unitId: "TR-101",
        serviceDate: "2023-12-28",
        reading: "45000 mi",
        notes: "Oil Change and Tire Rotation"
    },
    {
        timestamp: "2024-02-01T14:30:00Z",
        unitId: "SK-55",
        serviceDate: "2024-01-30",
        reading: "1200 hrs",
        notes: "Hydraulic Filter Change"
    }
];
