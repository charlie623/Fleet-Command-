import { Vehicle } from "@/types/vehicle";
import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";

interface DecommissionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (vehicle: Vehicle, reason: string, date: string, notes: string) => Promise<void>;
    vehicle: Vehicle | null;
}

export function DecommissionModal({ isOpen, onClose, onConfirm, vehicle }: DecommissionModalProps) {
    const [reason, setReason] = useState("Sold");
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (!isOpen || !vehicle) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await onConfirm(vehicle, reason, date, notes);
            onClose();
        } catch (error) {
            console.error(error);
            alert("Failed to decommission vehicle.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">

                {/* Header */}
                <div className="bg-red-50 border-b border-red-100 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-red-800 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5" />
                        Decommission Vehicle
                    </h2>
                    <button onClick={onClose} className="hover:bg-red-100 p-1 rounded transition text-red-600">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    <p className="text-gray-600 mb-6">
                        Are you sure you want to remove <strong>{vehicle.unitId}</strong> from the active fleet?
                        This action will move it to the archive.
                    </p>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Reason</label>
                            <select
                                value={reason}
                                onChange={(e) => setReason(e.target.value)}
                                className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                            >
                                <option value="Sold">Sold</option>
                                <option value="Wrecked">Wrecked</option>
                                <option value="Retired">Retired / Scrapped</option>
                                <option value="Other">Other</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Date</label>
                            <input
                                type="date"
                                required
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Notes (Optional)</label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                className="w-full border p-2 rounded focus:ring-2 focus:ring-red-500 outline-none"
                                rows={3}
                                placeholder="Additional details..."
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-3 mt-8">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded transition"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 py-2 bg-red-600 text-white font-bold rounded hover:bg-red-700 transition flex items-center gap-2"
                        >
                            {isSubmitting ? 'Processing...' : 'Confirm Decommission'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
