import { ServiceHistory, Vehicle } from "@/types/vehicle";

export interface VehicleRepository {
    getAll(): Promise<Vehicle[]>;
    getById(unitId: string): Promise<Vehicle | undefined>;
    create(vehicle: Vehicle): Promise<void>;
    update(vehicle: Vehicle): Promise<void>;
    delete(row: number): Promise<void>;

    // History
    getHistory(unitId: string): Promise<ServiceHistory[]>;
    logHistory(entry: ServiceHistory): Promise<void>;
}
