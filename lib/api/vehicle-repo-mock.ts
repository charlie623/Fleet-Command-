import { VehicleRepository } from "./types";
import { ServiceHistory, Vehicle, WorkOrder } from "@/types/vehicle";
import { MOCK_VEHICLES, MOCK_HISTORY } from "./mock-data";

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

class MockRepository implements VehicleRepository {
    private vehicles: Vehicle[] = [...MOCK_VEHICLES];
    private history: ServiceHistory[] = [...MOCK_HISTORY];
    private workOrders: WorkOrder[] = [];

    async getAll(): Promise<Vehicle[]> {
        await delay(500);
        return [...this.vehicles];
    }

    async getById(unitId: string): Promise<Vehicle | undefined> {
        await delay(200);
        return this.vehicles.find(v => v.unitId === unitId);
    }

    async create(vehicle: Vehicle): Promise<void> {
        await delay(500);
        const newRow = this.vehicles.length > 0 ? Math.max(...this.vehicles.map(v => v.row || 0)) + 1 : 2;
        this.vehicles.push({ ...vehicle, row: newRow });
    }

    async update(vehicle: Vehicle): Promise<void> {
        await delay(500);
        const index = this.vehicles.findIndex(v => v.row === vehicle.row);
        if (index !== -1) {
            this.vehicles[index] = vehicle;
        }
    }

    async delete(row: number): Promise<void> {
        await delay(500);
        this.vehicles = this.vehicles.filter(v => v.row !== row);
    }

    async getHistory(unitId: string): Promise<ServiceHistory[]> {
        await delay(300);
        return this.history.filter(h => h.unitId === unitId);
    }

    async logHistory(entry: ServiceHistory): Promise<void> {
        await delay(300);
        // Assign a mock row if not present
        const newRow = this.history.length + 2;
        this.history.push({ ...entry, row: newRow });
    }

    async updateHistory(entry: ServiceHistory): Promise<void> {
        await delay(300);
        if (!entry.row) return;
        const index = this.history.findIndex(h => h.row === entry.row);
        if (index !== -1) {
            this.history[index] = entry;
        }
    }

    async deleteHistory(row: number): Promise<void> {
        await delay(300);
        this.history = this.history.filter(h => h.row !== row);
    }

    // Work Orders
    async getWorkOrders(includeCompleted: boolean = false): Promise<WorkOrder[]> {
        await delay(300);
        if (includeCompleted) return [...this.workOrders];
        return this.workOrders.filter(o => o.status !== 'Completed');
    }

    async createWorkOrder(order: WorkOrder): Promise<void> {
        await delay(300);
        const newRow = this.workOrders.length + 2;
        this.workOrders.push({ ...order, row: newRow });
    }

    async updateWorkOrder(order: WorkOrder): Promise<void> {
        await delay(300);
        const index = this.workOrders.findIndex(o => o.id === order.id);
        if (index !== -1) {
            this.workOrders[index] = order;
        }
    }

    async deleteWorkOrder(row: number): Promise<void> {
        await delay(300);
        this.workOrders = this.workOrders.filter(o => o.row !== row);
    }
}

export const vehicleRepo = new MockRepository();
