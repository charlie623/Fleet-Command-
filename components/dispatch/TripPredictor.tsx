"use client";

import { Vehicle } from "@/types/vehicle";
import { calculatePredictions, getServiceLimit, SERVICE_LIMITS } from "@/lib/predictive-maintenance";
import { AlertTriangle, CheckCircle, Gauge, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface TripPredictorProps {
    vehicle: Vehicle | null;
    tripDistance: number;
    destination: string;
}

export function TripPredictor({ vehicle, tripDistance, destination }: TripPredictorProps) {
    if (!vehicle || tripDistance === 0) {
        return (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 p-12 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                <Gauge className="w-12 h-12 mb-4 opacity-50" />
                <p className="font-medium">Select a vehicle and trip to see impact analysis.</p>
            </div>
        );
    }

    const currentMiles = vehicle.currentMiles;
    const projectedMiles = currentMiles + tripDistance;
    const limit = getServiceLimit(vehicle);
    const lastService = vehicle.lastServicedMiles;
    const serviceDueAt = lastService + limit;

    // Impact Calculation
    const milesBeforeTrip = serviceDueAt - currentMiles;
    const milesAfterTrip = serviceDueAt - projectedMiles;

    // Status Logic
    const isSafe = milesAfterTrip > 0;
    const isOverdueNow = milesBeforeTrip < 0;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full">
            <div className="p-6 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-bold text-gray-800">Trip Impact Analysis</h3>
                    <p className="text-sm text-gray-500">Projected Odometer & Maintenance</p>
                </div>
                {!isSafe && (
                    <div className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 animate-pulse">
                        <AlertTriangle className="w-4 h-4" /> HAZARD
                    </div>
                )}
                {isSafe && (
                    <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" /> SAFE
                    </div>
                )}
            </div>

            <div className="p-6 space-y-8 flex-1">

                {/* Trip Visualization */}
                <div className="relative pt-6 pb-2">
                    <div className="flex justify-between text-sm font-bold text-gray-500 mb-2">
                        <span>Current</span>
                        <span>Trip (+{tripDistance.toLocaleString()} mi)</span>
                        <span>Projected</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-100 p-3 rounded-lg border border-gray-200 text-center">
                            <div className="text-2xl font-bold text-gray-800">{currentMiles.toLocaleString()}</div>
                            <div className="text-xs text-gray-400 font-mono">ODOMETER</div>
                        </div>
                        <ArrowRight className="text-gray-300 w-6 h-6" />
                        <div className="flex-1 bg-blue-50 p-3 rounded-lg border border-blue-100 text-center">
                            <div className="text-2xl font-bold text-blue-700">{projectedMiles.toLocaleString()}</div>
                            <div className="text-xs text-blue-400 font-mono">PROJECTED</div>
                        </div>
                    </div>
                </div>

                {/* Maintenance Impact Bar */}
                <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                        <span className="font-medium text-gray-700">Oil Change Status</span>
                        <span className="text-gray-500">{limit.toLocaleString()} mi Interval</span>
                    </div>

                    {/* Progress Bar Container */}
                    <div className="h-4 bg-gray-200 rounded-full overflow-hidden relative">
                        {/* Current Progress */}
                        <div
                            className={cn("h-full absolute left-0 top-0 transition-all", isOverdueNow ? "bg-red-500" : "bg-green-500")}
                            style={{ width: `${Math.min(100, ((currentMiles - lastService) / limit) * 100)}%` }}
                        />
                        {/* Trip Addition (Projected) */}
                        <div
                            className={cn("h-full absolute top-0 opacity-50 striped-bar transition-all", isSafe ? "bg-yellow-400" : "bg-red-600")}
                            style={{
                                left: `${Math.min(100, ((currentMiles - lastService) / limit) * 100)}%`,
                                width: `${Math.min(100, (tripDistance / limit) * 100)}%`
                            }}
                        />
                        {/* Marker for Limit */}
                        <div className="absolute right-0 top-0 bottom-0 w-0.5 bg-black/20" />
                    </div>

                    <div className="flex justify-between text-xs mt-1">
                        <span className="text-gray-500">Last Service: {lastService.toLocaleString()}</span>
                        <span className="font-bold text-gray-800">Due At: {serviceDueAt.toLocaleString()}</span>
                    </div>
                </div>

                {/* Alert Box */}
                {!isSafe && (
                    <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg">
                        <div className="flex gap-3">
                            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
                            <div>
                                <h4 className="font-bold text-red-800">Maintenance Hazard Detected</h4>
                                <p className="text-sm text-red-700 mt-1">
                                    This trip will push <strong>{vehicle.unitId}</strong> over its service limit by <strong>{Math.abs(milesAfterTrip).toLocaleString()} miles</strong>.
                                </p>
                                <p className="text-sm font-bold text-red-800 mt-2">Recommendation: Assign a different vehicle or schedule service immediately after return.</p>
                            </div>
                        </div>
                    </div>
                )}

                {isSafe && milesAfterTrip < 500 && (
                    <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r-lg">
                        <div className="flex gap-3">
                            <AlertTriangle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
                            <div>
                                <h4 className="font-bold text-yellow-800">Cutting it Close</h4>
                                <p className="text-sm text-yellow-700 mt-1">
                                    Vehicle will return with only <strong>{milesAfterTrip.toLocaleString()} miles</strong> remaining before service.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {isSafe && milesAfterTrip >= 500 && (
                    <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg">
                        <div className="flex gap-3">
                            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                            <div>
                                <h4 className="font-bold text-green-800">All Systems Go</h4>
                                <p className="text-sm text-green-700 mt-1">
                                    Vehicle will return with <strong>{milesAfterTrip.toLocaleString()} miles</strong> of buffer.
                                </p>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}

// Add some CSS for striped bar if not present globally
// .striped-bar { background-image: linear-gradient(45deg,rgba(255,255,255,.15) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.15) 50%,rgba(255,255,255,.15) 75%,transparent 75%,transparent); background-size: 1rem 1rem; }
