import { getAllServiceHistory, getVehicles } from "@/lib/actions";
import { ServiceLogTable } from "@/components/service/ServiceLogTable";

export default async function ServiceLogsPage() {
    const [history, vehicles] = await Promise.all([
        getAllServiceHistory(),
        getVehicles()
    ]);

    return (
        <div className="min-h-screen bg-gray-50/30 pb-20">
            <main className="container mx-auto px-4 py-8 max-w-7xl">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Service Logs</h1>
                        <p className="text-gray-500 mt-1">Digital Filing Cabinet • Master Maintenance Records</p>
                    </div>
                </div>

                <ServiceLogTable history={history} vehicles={vehicles} />
            </main>
        </div>
    );
}
