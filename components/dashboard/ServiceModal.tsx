import { Vehicle, ServiceHistory } from "@/types/vehicle";
import { predictVehicleStats } from "@/lib/predictive-maintenance";
import { useState, useEffect } from "react";
import { X, Wrench, History, Loader2 } from "lucide-react";
import { getServiceHistory } from "@/lib/actions";

interface ServiceModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (vehicle: Vehicle, date: string, reading: number, notes: string, cost: number, gallons?: number, price?: number) => Promise<void>;
    vehicle: Vehicle | null;
}

export function ServiceModal({ isOpen, onClose, onConfirm, vehicle }: ServiceModalProps) {
    const [date, setDate] = useState("");
    const [reading, setReading] = useState<number>(0);
    const [notes, setNotes] = useState("");
    const [cost, setCost] = useState<number | "">(""); // Start empty
    const [gallons, setGallons] = useState<number | "">("");
    const [pricePerGallon, setPricePerGallon] = useState<number | "">("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [recentHistory, setRecentHistory] = useState<ServiceHistory[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    useEffect(() => {
        if (isOpen && vehicle) {
            setDate(new Date().toISOString().split('T')[0]); // Default to today
            setNotes("");
            setCost("");
            setGallons("");
            setPricePerGallon("");

            // Initial: default to last known database value
            const dbReading = vehicle.type === 'Skid Loader' ? vehicle.currentHours : vehicle.currentMiles;
            setReading(dbReading);

            // Fetch History & Calculate Prediction
            setLoadingHistory(true);
            getServiceHistory(vehicle.unitId)
                .then(data => {
                    // 1. Set History
                    const sorted = data.sort((a, b) => new Date(b.serviceDate).getTime() - new Date(a.serviceDate).getTime());
                    setRecentHistory(sorted.slice(0, 3));

                    // 2. Smart Odometer Logic 🧠
                    const stats = predictVehicleStats(vehicle, data);
                    if (stats.dailyUsageRate > 0) {
                        // Calculate days since last known reading update? 
                        // Actually, we don't track "when" currentMiles was updated in the DB explicitly in `Vehicle` interface (we have lastServicedDate).
                        // BUT, `vehicle.currentMiles` is expected to be "current".
                        // However, for the purpose of a NEW service log, passing time means miles accrued.
                        // Let's assume `vehicle.currentMiles` was valid as of `vehicle.lastServicedDate` (approx) or we just add usage since... wait.
                        // We update `currentMiles` manually or via service logs. So `currentMiles` IS the last log reading usually.

                        // Better approach:
                        // Last Service Date -> Today = Days Diff
                        // Estimate = Last Service Reading + (Days Diff * Daily Rate)

                        if (sorted.length > 0) {
                            const lastLog = sorted[0];
                            const lastDate = new Date(lastLog.serviceDate);
                            const today = new Date();
                            const diffTime = Math.abs(today.getTime() - lastDate.getTime());
                            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                            if (diffDays > 0) {
                                const lastVal = parseInt(lastLog.reading.replace(/\D/g, '')) || 0;
                                const estimated = Math.round(lastVal + (diffDays * stats.dailyUsageRate));

                                // Only auto-fill if estimate is greater than current DB value (sanity check)
                                if (estimated > dbReading) {
                                    setReading(estimated);
                                }
                            }
                        }
                    }
                })
                .finally(() => setLoadingHistory(false));
        }
    }, [isOpen, vehicle]);

    if (!isOpen || !vehicle) return null;

    const isSkid = vehicle.type === 'Skid Loader';
    const readingLabel = isSkid ? "Current Hours" : "Current Odometer (Miles)";

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onConfirm(
                vehicle,
                date,
                reading,
                notes,
                Number(cost) || 0,
                gallons === "" ? undefined : Number(gallons),
                pricePerGallon === "" ? undefined : Number(pricePerGallon)
            );
            onClose();
        } catch (error) {
            console.error(error);
            alert("Failed to log service.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const TAGS = ["Oil Change", "Fuel", "Grease", "Tire Check", "Inspection", "Filter Change", "Battery Check", "Brake Check"];

    const toggleTag = (tag: string) => {
        if (notes.includes(tag)) {
            setNotes(notes.replace(tag, "").replace(", , ", ", ").trim().replace(/^, /, "").replace(/, $/, ""));
        } else {
            setNotes(notes ? `${notes}, ${tag}` : tag);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
                <div className="bg-blue-600 px-6 py-4 flex justify-between items-center text-white flex-shrink-0">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <Wrench className="w-5 h-5" /> Quick Service
                    </h2>
                    <button onClick={onClose} className="hover:bg-white/20 p-1 rounded transition"><X className="w-5 h-5" /></button>
                </div>

                <div className="overflow-y-auto p-6 space-y-4">

                    {/* Recent History Context */}
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                        <h3 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-1">
                            <History className="w-3 h-3" /> Recent History
                        </h3>
                        {loadingHistory ? (
                            <div className="flex justify-center py-2"><Loader2 className="w-4 h-4 animate-spin text-gray-400" /></div>
                        ) : recentHistory.length > 0 ? (
                            <div className="space-y-2">
                                {recentHistory.map((h, i) => (
                                    <div key={i} className="text-xs border-b border-gray-100 last:border-0 pb-1 last:pb-0">
                                        <div className="flex justify-between font-bold text-gray-700">
                                            <span>{h.serviceDate}</span>
                                            <span>{h.reading}</span>
                                        </div>
                                        <div className="text-gray-600 truncate">{h.notes}</div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-xs text-center text-gray-400 italic">No history found</div>
                        )}
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="text-sm text-gray-500 mb-2">
                            Logging service for <strong>{vehicle.unitId}</strong>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Service Date</label>
                            <input
                                type="date"
                                required
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">{readingLabel}</label>
                            <input
                                type="number"
                                required
                                value={reading}
                                onChange={(e) => setReading(parseInt(e.target.value) || 0)}
                                className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Quick Tags</label>
                            <div className="flex flex-wrap gap-2 mb-2">
                                {TAGS.map(tag => (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => toggleTag(tag)}
                                        className={`px-2 py-1 text-xs rounded-full border transition-all ${notes.includes(tag) ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}
                                    >
                                        {tag}
                                    </button>
                                ))}
                            </div>
                            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Service Notes</label>
                            <textarea
                                required
                                placeholder="e.g. Oil Change, Tire Rotation..."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-700 uppercase mb-1">Service Cost ($)</label>
                            <input
                                type="number"
                                placeholder="0.00"
                                step="0.01"
                                value={cost}
                                onChange={(e) => setCost(e.target.value === "" ? "" : parseFloat(e.target.value))}
                                className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                            />
                        </div>

                        {/* Fuel Logging Section */}
                        {(vehicle.fuelType || notes.includes('Fuel')) && (
                            <div className="bg-orange-50 p-3 rounded border border-orange-100 space-y-3">
                                <h4 className="text-xs font-bold text-orange-800 uppercase flex items-center gap-1">
                                    ⛽ Fuel Log {vehicle.fuelType && <span className="text-[10px] bg-white px-1 rounded border border-orange-200">{vehicle.fuelType}</span>}
                                </h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Gallons</label>
                                        <input
                                            type="number"
                                            placeholder="0.0"
                                            step="0.1"
                                            value={gallons}
                                            onChange={(e) => {
                                                const g = e.target.value === "" ? "" : parseFloat(e.target.value);
                                                setGallons(g);
                                                // Auto-calc cost if price is set
                                                if (typeof g === 'number' && typeof pricePerGallon === 'number') {
                                                    setCost(parseFloat((g * pricePerGallon).toFixed(2)));
                                                }
                                            }}
                                            className="w-full border p-2 rounded text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-bold text-gray-600 uppercase mb-1">Price / Gal</label>
                                        <input
                                            type="number"
                                            placeholder="0.00"
                                            step="0.01"
                                            value={pricePerGallon}
                                            onChange={(e) => {
                                                const p = e.target.value === "" ? "" : parseFloat(e.target.value);
                                                setPricePerGallon(p);
                                                // Auto-calc cost if gallons is set
                                                if (typeof gallons === 'number' && typeof p === 'number') {
                                                    setCost(parseFloat((gallons * p).toFixed(2)));
                                                }
                                            }}
                                            className="w-full border p-2 rounded text-sm focus:ring-2 focus:ring-orange-500 outline-none"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="pt-2 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2 text-gray-600 font-bold hover:bg-gray-100 rounded text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="px-6 py-2 bg-blue-600 text-white font-bold rounded hover:bg-blue-700 transition shadow-sm text-sm"
                            >
                                {isSubmitting ? 'Saving...' : 'Log Service'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
