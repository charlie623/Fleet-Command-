import { getVehicles, getAllServiceHistory, getWorkOrders } from "@/lib/actions";
import { calculatePredictions } from "@/lib/predictive-maintenance";
import { ScheduleDashboard } from "@/components/schedule/ScheduleDashboard";

export default async function SchedulePage() {
    const [vehicles, history, orders] = await Promise.all([
        getVehicles(),
        getAllServiceHistory(),
        getWorkOrders(true)
    ]);

    const predictions = calculatePredictions(vehicles, history);

    return (
        <div className="p-8">
            <h1 className="text-3xl font-bold text-gray-800 mb-2 flex items-center gap-2">
                Maintenance Schedule
            </h1>
            <p className="text-gray-500 mb-8">Unified view of manual work orders and predictive maintenance alerts.</p>

            <ScheduleDashboard predictions={predictions} vehicles={vehicles} initialOrders={orders} />
        </div>
    );
}
