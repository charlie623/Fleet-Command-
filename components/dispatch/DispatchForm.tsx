"use client";

import { useState } from "react";
import { Vehicle } from "@/types/vehicle";
import { Search, MapPin, Navigation, Truck, Loader2, CheckCircle, Calculator, Map as MapIcon } from "lucide-react";
import { logDispatch } from "@/lib/actions";

interface DispatchFormProps {
    vehicles: Vehicle[];
    onAnalyze: (unitId: string, destination: string, distance: number) => void;
}

export function DispatchForm({ vehicles, onAnalyze }: DispatchFormProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedUnitId, setSelectedUnitId] = useState("");
    const [destination, setDestination] = useState("");
    const [distance, setDistance] = useState<string>(""); // Keep as string for input
    const [isRoundTrip, setIsRoundTrip] = useState(true);

    // Submission State
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const filteredVehicles = vehicles.filter(v =>
        v.unitId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.type.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleAnalyze = () => {
        if (!selectedUnitId || !distance) return;

        let dist = parseFloat(distance);
        if (isNaN(dist)) return;

        if (isRoundTrip) dist *= 2;

        onAnalyze(selectedUnitId, destination, dist);
    };

    const handleConfirmDispatch = async () => {
        if (!selectedUnitId || !destination || !distance) return;

        setIsSubmitting(true);
        try {
            let dist = parseFloat(distance);
            if (isRoundTrip) dist *= 2;

            await logDispatch(selectedUnitId, destination, dist);
            setIsSuccess(true);

            // Reset after delay
            setTimeout(() => {
                setIsSuccess(false);
                setDestination("");
                setDistance("");
                setSelectedUnitId("");
                setSearchTerm("");
            }, 3000);

        } catch (e) {
            console.error("Dispatch failed", e);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="bg-green-50 border border-green-200 rounded-xl p-12 text-center animate-in fade-in zoom-in duration-300">
                <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-xl font-bold text-green-900">Dispatch Logged!</h3>
                <p className="text-green-700 mt-2">The trip has been recorded and mileage projected.</p>
            </div>
        );
    }

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 space-y-6">
            <h2 className="text-lg font-semibold text-gray-900 border-b pb-4">New Dispatch</h2>

            {/* 1. Select Vehicle */}
            <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Select Vehicle</label>
                <div className="relative">
                    <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search Unit ID..."
                        className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Vehicle Grid (Mini) */}
                <div className="grid grid-cols-3 gap-2 mt-2 max-h-48 overflow-y-auto">
                    {filteredVehicles.slice(0, 12).map(v => (
                        <button
                            key={v.unitId}
                            onClick={() => {
                                setSelectedUnitId(v.unitId);
                                if (distance) setTimeout(handleAnalyze, 100);
                            }}
                            className={`p-2 text-sm border rounded-lg flex flex-col items-center gap-1 transition-colors
                                ${selectedUnitId === v.unitId
                                    ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500'
                                    : 'hover:bg-gray-50 text-gray-600'}`}
                        >
                            <Truck className="w-4 h-4" />
                            <span className="font-medium">{v.unitId}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* 2. Trip Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">Destination</label>
                    <div className="relative flex gap-2">
                        <div className="relative flex-1">
                            <MapPin className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Job Site / City"
                                className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={destination}
                                onChange={(e) => setDestination(e.target.value)}
                            />
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">One-Way Distance (mi)</label>
                    <div className="flex gap-2">
                        <div className="relative flex-1">
                            <Navigation className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                            <input
                                type="number"
                                placeholder="0"
                                className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
                                value={distance}
                                onChange={(e) => {
                                    setDistance(e.target.value);
                                }}
                                onBlur={handleAnalyze}
                            />
                        </div>
                        <button
                            onClick={async () => {
                                if (!destination) return;
                                setIsSubmitting(true); // Reuse submitting state for loader icon
                                try {
                                    const { calculateTrip } = await import("@/lib/actions");
                                    const result = await calculateTrip("", destination);
                                    if (result) {
                                        setDistance(result.distance.toString());
                                        // Auto-analyze after fetch
                                        setTimeout(handleAnalyze, 100);
                                    } else {
                                        alert("Could not find route. Please enter distance manually.");
                                    }
                                } catch (e) {
                                    console.error(e);
                                    alert("Error calculating distance.");
                                } finally {
                                    setIsSubmitting(false);
                                }
                            }}
                            className="px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors flex items-center gap-1"
                            title="Calculate Distance with Google Maps"
                        >
                            <MapIcon className="w-4 h-4" />
                            <span className="text-xs font-bold">Maps</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 3. Round Trip Toggle */}
            <div className="flex items-center gap-2">
                <input
                    type="checkbox"
                    id="roundTrip"
                    checked={isRoundTrip}
                    onChange={(e) => {
                        setIsRoundTrip(e.target.checked);
                        setTimeout(handleAnalyze, 100);
                    }}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <label htmlFor="roundTrip" className="text-sm text-gray-700">Calculate as Round Trip (x2)</label>
            </div>

            {/* Total Preview */}
            {distance && (
                <div className="bg-gray-50 p-4 rounded-lg flex justify-between items-center border border-gray-100">
                    <span className="text-sm text-gray-500">Total Trip Distance:</span>
                    <span className="text-xl font-bold text-gray-900">
                        {(parseFloat(distance) * (isRoundTrip ? 2 : 1)).toLocaleString()} mi
                    </span>
                </div>
            )}

            {/* Actions */}
            <div className="pt-4 flex gap-3">
                <button
                    onClick={handleAnalyze}
                    className="flex-1 py-2 px-4 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                >
                    <Calculator className="w-4 h-4" />
                    Preview Impact
                </button>
                <button
                    onClick={handleConfirmDispatch}
                    disabled={!selectedUnitId || !destination || !distance || isSubmitting}
                    className="flex-1 py-2 px-4 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Saving...
                        </>
                    ) : (
                        "Confirm & Dispatch"
                    )}
                </button>
            </div>
        </div>
    );
}
