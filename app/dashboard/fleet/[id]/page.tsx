import { getVehicles, getServiceHistory, getWorkOrders, getDispatchLogs } from "@/lib/actions";
import { Vehicle, ServiceHistory, WorkOrder, DispatchLog } from "@/types/vehicle";
import { Wrench, MapPin, Calendar, Truck, Clock, AlertTriangle, FileText, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface PageProps {
    params: { id: string };
}

export default async function VehicleProfilePage({ params }: PageProps) {
    const unitId = decodeURIComponent(params.id);

    // Parallel Fetching
    const [vehicles, history, workOrders, dispatchLogs] = await Promise.all([
        getVehicles(),
        getServiceHistory(unitId),
        getWorkOrders(true), // Include completed
        getDispatchLogs()
    ]);

    const vehicle = vehicles.find(v => v.unitId === unitId);

    if (!vehicle) {
        return <div className="p-8 text-center text-red-500">Vehicle not found</div>;
    }

    // Filter related data
    const vehicleWorkOrders = workOrders.filter(wo => wo.unitId === unitId);
    const vehicleDispatchLogs = dispatchLogs.filter(dl => dl.unitId === unitId);

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">

            {/* Header Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                    <div className={cn(
                        "p-4 rounded-full",
                        vehicle.status === 'Active' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    )}>
                        <Truck className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">{vehicle.unitId}</h1>
                        <p className="text-gray-500">{vehicle.year} {vehicle.description}</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <span className={cn(
                        "px-3 py-1 rounded-full text-sm font-bold",
                        vehicle.status === 'Active' ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    )}>
                        {vehicle.status}
                    </span>
                    <Link href={`/dashboard?edit=${vehicle.unitId}`} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-bold text-sm">
                        Edit
                    </Link>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Left Column: Specs & Status */}
                <div className="space-y-6">
                    {/* Specs Card */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-gray-500" />
                            Specs
                        </h2>
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">VIN</span>
                                <span className="font-mono font-bold text-gray-800">{vehicle.vin || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Type</span>
                                <span className="font-medium text-gray-800">{vehicle.type}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">Engine</span>
                                <span className="font-medium text-gray-800">{vehicle.fuelType} {vehicle.engineSize}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">GVW</span>
                                <span className="font-medium text-gray-800">{vehicle.gvw?.toLocaleString()} lbs</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-500">License Plate</span>
                                <span className="font-medium text-gray-800">{vehicle.plate || 'N/A'}</span>
                            </div>
                            <div className="flex justify-between py-2">
                                <span className="text-gray-500">Towing Cap</span>
                                <span className="font-medium text-gray-800">{vehicle.towingCapacity?.toLocaleString()} lbs</span>
                            </div>
                        </div>
                    </div>

                    {/* Current Status Card */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-gray-500" />
                            Current Status
                        </h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-3 bg-blue-50 rounded-lg text-center">
                                <div className="text-xs text-blue-600 font-bold uppercase">Odometer</div>
                                <div className="text-xl font-bold text-blue-900">{vehicle.currentMiles.toLocaleString()}</div>
                                <div className="text-xs text-blue-400">mi</div>
                            </div>
                            <div className="p-3 bg-orange-50 rounded-lg text-center">
                                <div className="text-xs text-orange-600 font-bold uppercase">Hours</div>
                                <div className="text-xl font-bold text-orange-900">{vehicle.currentHours.toLocaleString()}</div>
                                <div className="text-xs text-orange-400">hrs</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: Unified Feed */}
                <div className="lg:col-span-2 space-y-6">

                    {/* Active Work Orders */}
                    {vehicleWorkOrders.filter(wo => wo.status !== 'Completed').length > 0 && (
                        <div className="bg-amber-50 rounded-xl border border-amber-200 p-6">
                            <h2 className="text-lg font-bold text-amber-800 mb-4 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5" />
                                Active Issues
                            </h2>
                            <div className="space-y-3">
                                {vehicleWorkOrders.filter(wo => wo.status !== 'Completed').map(wo => (
                                    <div key={wo.id} className="bg-white p-3 rounded-lg border border-amber-100 flex justify-between items-center">
                                        <div className="flex items-center gap-3">
                                            <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                                            <span className="font-medium text-gray-800">{wo.task}</span>
                                        </div>
                                        <span className="text-xs text-amber-600 font-bold bg-amber-50 px-2 py-1 rounded">
                                            Due {wo.dueDate ? new Date(wo.dueDate).toLocaleDateString() : 'ASAP'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Service History Feed */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                            <Wrench className="w-5 h-5 text-gray-500" />
                            Service History
                        </h2>
                        <div className="space-y-6 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-100">
                            {history.length === 0 ? (
                                <div className="text-center text-gray-400 py-8">No service history recorded.</div>
                            ) : (
                                history.sort((a, b) => new Date(b.serviceDate).getTime() - new Date(a.serviceDate).getTime()).map((h, i) => (
                                    <div key={h.id || i} className="relative pl-10">
                                        <div className="absolute left-2 top-1 w-4 h-4 rounded-full bg-green-100 border-2 border-green-500"></div>
                                        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1">
                                            <div>
                                                <h3 className="font-bold text-gray-800">{h.notes}</h3>
                                                <p className="text-sm text-gray-500">{vehicle.type === 'Skid Loader' ? `${h.reading} hrs` : `${h.reading} mi`}</p>
                                            </div>
                                            <div className="text-sm text-gray-400 font-medium">
                                                {new Date(h.serviceDate).toLocaleDateString()}
                                            </div>
                                        </div>
                                        {/* Cost Badge */}
                                        {(h.cost ?? 0) > 0 && (
                                            <div className="mt-1 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">
                                                ${(h.cost ?? 0).toLocaleString()}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
