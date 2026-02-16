import { ServiceHistory } from "@/types/vehicle";
import { X, Calendar, Wrench, Download, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { useState } from "react";

interface ServiceHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    unitId: string;
    history: ServiceHistory[];
    onDelete?: (row: number) => Promise<void>;
}

export function ServiceHistoryModal({ isOpen, onClose, unitId, history, onDelete }: ServiceHistoryModalProps) {
    if (!isOpen) return null;

    const handleExport = () => {
        let csvContent = "data:text/csv;charset=utf-8,Date Logged,Unit ID,Service Date,Reading,Notes\n";
        history.forEach(row => {
            csvContent += `${row.timestamp},${row.unitId},${row.serviceDate},${row.reading},"${row.notes || ''}"\n`;
        });
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `${unitId}_History.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl m-4 overflow-hidden">
                <div className="flex justify-between items-center p-4 border-b border-gray-100">
                    <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Wrench className="w-5 h-5 text-primary" />
                        Service History: <span className="text-primary font-mono">{unitId}</span>
                    </h2>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full transition-colors">
                        <X className="w-5 h-5 text-gray-500" />
                    </button>
                </div>

                <div className="p-0 max-h-[60vh] overflow-y-auto">
                    {history.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            No service history records found.
                        </div>
                    ) : (
                        <table className="w-full text-sm text-left">
                            <thead className="bg-gray-50 text-gray-600 font-medium sticky top-0">
                                <tr>
                                    <th className="px-6 py-3">Service Date</th>
                                    <th className="px-6 py-3">Reading</th>
                                    <th className="px-6 py-3">Notes</th>
                                    <th className="px-6 py-3 text-xs text-gray-400">Logged At</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {history.map((entry, idx) => (
                                    <tr key={idx} className="hover:bg-gray-50/50 group">
                                        <td className="px-6 py-3 font-medium text-gray-800">
                                            {format(parseISO(entry.serviceDate), 'MMM d, yyyy')}
                                        </td>
                                        <td className="px-6 py-3 font-mono text-gray-600">{entry.reading}</td>
                                        <td className="px-6 py-3 text-gray-600">{entry.notes}</td>
                                        <td className="px-6 py-3 text-xs text-gray-400">
                                            {format(parseISO(entry.timestamp), 'MM/dd/yy HH:mm')}
                                        </td>
                                        <td className="px-6 py-3 text-right">
                                            {onDelete && entry.row && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (confirm("Delete this history record?")) {
                                                            onDelete(entry.row!);
                                                        }
                                                    }}
                                                    className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition opacity-0 group-hover:opacity-100"
                                                    title="Delete Log"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-2">
                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded hover:bg-gray-50 font-medium shadow-sm transition-colors text-sm"
                    >
                        <Download className="w-4 h-4" />
                        Download CSV
                    </button>
                    <button
                        onClick={onClose}
                        className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded hover:bg-gray-50 font-medium shadow-sm transition-colors text-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
