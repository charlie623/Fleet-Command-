'use client';

import { useState, useMemo } from 'react';
import { Vehicle } from '@/types/vehicle';
import { CheckCircle, XCircle, AlertTriangle, Truck, Link2, Printer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getDisplayUnitId, MANUAL_TOWING_COMPATIBILITY } from '@/lib/fleet-logic';
import { generateTowingPDF } from '@/lib/pdf-generator';

interface TowingClientProps {
    vehicles: Vehicle[];
}

export default function TowingClient({ vehicles }: TowingClientProps) {
    // Filter "Trucks" (Relaxed: Include anything that IS a Truck, even if cap is 0)
    const towVehicles = useMemo(() => {
        return vehicles.filter(v => v.type === 'Truck' || (v.towingCapacity && v.towingCapacity > 0));
    }, [vehicles]);

    // Filter "Towables" (Relaxed: Include all trailers/equipment even if GVW missing)
    const towables = useMemo(() => {
        return vehicles.filter(v =>
            (v.type === 'Trailer' || v.type === 'Skid Loader' || v.type === 'UTV' || v.gvw)
        ).sort((a, b) => (a.gvw || 0) - (b.gvw || 0));
    }, [vehicles]);

    // Manual Compatibility Matrix (As provided by User)
    // Maps Truck Unit ID -> List of Allowed Trailer Unit IDs
    const getCompatibleList = (truckId: string, truck?: Vehicle) => {
        // 1. Priority: Check if the Google Sheet has explicit "Compatible Trailers" listed
        // Format expectations: "7, 11, 15" or "15,16"
        if (truck && truck.compatibleTrailers && truck.compatibleTrailers.trim().length > 0) {
            return truck.compatibleTrailers.split(',').map(s => s.trim()).filter(s => s.length > 0);
        }

        // 2. Fallback: Use Logic Hardcoded List (Imported from fleet-logic)
        // Normalize search: Try exact match, or match without leading zeros, or loose box match
        // The sheet might have "TR-04" or just "4". The config uses "4".

        // Try stripping non-digits
        const digits = truckId.replace(/\D/g, ''); // "TR-04" -> "04"
        const number = parseInt(digits || "0").toString(); // "04" -> "4"

        if (MANUAL_TOWING_COMPATIBILITY[number]) {
            return MANUAL_TOWING_COMPATIBILITY[number];
        }

        // Fallback: Return empty or handle unknown trucks
        return [];
    };

    const handlePrint = () => {
        generateTowingPDF(vehicles, getCompatibleList);
    };

    const checkCompatibility = (truck: Vehicle, item: Vehicle) => {
        const issues: string[] = [];
        let isCompatible = true;

        // Weight Check
        const capacity = truck.towingCapacity || 0;
        const weight = item.gvw || 0;

        if (weight === 0) {
            issues.push("Item has no GVW recorded");
            // Not necessarily a fail, but a warning
        } else if (weight > capacity) {
            isCompatible = false;
            issues.push(`Overweight: ${weight.toLocaleString()} lbs > ${capacity.toLocaleString()} lbs Cap`);
        }

        // Hitch Check
        if (truck.hitchType && item.hitchType && truck.hitchType !== 'None' && item.hitchType !== 'None') {
            if (truck.hitchType !== item.hitchType) {
                isCompatible = false;
                issues.push(`Hitch Mismatch: Truck has ${truck.hitchType}, Item needs ${item.hitchType}`);
            }
        }

        return { isCompatible, issues };
    };



    return (
        <div className="max-w-7xl mx-auto p-6 space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <Link2 className="w-8 h-8 text-primary" />
                        The Hitch
                    </h1>
                    <p className="text-gray-500 mt-2">Towing Compatibility Matrix</p>
                </div>

                <button
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-sm font-medium"
                >
                    <Printer className="w-5 h-5" />
                    Print PDF
                </button>
            </div>

            {/* Matrix Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                                <th className="px-6 py-4 font-bold text-gray-700 w-1/3">Truck</th>
                                <th className="px-6 py-4 font-bold text-gray-700">Compatible Trailers / Equipment</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {towVehicles.map(truck => {
                                // Get Manual List (or Dynamic from Sheet)
                                const allowedIds = getCompatibleList(truck.unitId, truck);

                                // Map IDs to actual vehicle objects if needed, or just display the IDs
                                // The user's list was just numbers "7, 11, 17".

                                return (
                                    <tr key={truck.unitId} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4 align-top w-1/3 border-r border-gray-100/50">
                                            <div className="flex items-center gap-3">
                                                <span className="bg-primary/10 text-primary font-bold px-2 py-1 rounded text-sm">
                                                    {getDisplayUnitId(truck)}
                                                </span>
                                                <div>
                                                    <div className="font-bold text-gray-800">{truck.description}</div>
                                                    <div className="text-xs text-gray-500 mt-1">
                                                        <span className="text-gray-600">Cap: {truck.towingCapacity?.toLocaleString()} lbs • {truck.hitchType}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 align-top">
                                            {allowedIds.length > 0 ? (
                                                <div className="flex flex-wrap gap-2">
                                                    {allowedIds.map(id => (
                                                        <span key={id} className="bg-green-100 text-green-800 px-2 py-1 rounded-md text-sm font-bold border border-green-200 shadow-sm">
                                                            {id}
                                                        </span>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 italic text-sm">
                                                    No compatible items listed.
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
