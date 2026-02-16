import { getVehicles, getAllServiceHistory, getWorkOrders } from "@/lib/actions";
import { AnalyticsDashboard } from "@/components/analytics/AnalyticsDashboard";

export default async function AnalyticsPage() {
    const [vehicles, history, orders] = await Promise.all([
        getVehicles(),
        getAllServiceHistory(),
        getWorkOrders(false)
    ]);

    return (
        <div className="p-8">
            <AnalyticsDashboard vehicles={vehicles} history={history} orders={orders} />
        </div>
    );
}
