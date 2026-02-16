
import { getVehicles, getWorkOrders } from "@/lib/actions";
import { MonitorDashboard } from "@/components/monitor/MonitorDashboard";

export default async function MonitorPage() {
    // 1. Fetch Data on Server (Parallel for speed)
    const [vehicles, orders] = await Promise.all([
        getVehicles(),
        getWorkOrders(false)
    ]);

    // 2. Pass to Client Component
    return <MonitorDashboard initialVehicles={vehicles} initialOrders={orders} />;
}
