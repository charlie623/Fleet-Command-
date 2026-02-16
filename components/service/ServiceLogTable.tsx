"use client";

import { useState } from "react";
import { ServiceHistory, Vehicle } from "@/types/vehicle";
import { Search, Printer, ChevronUp, ChevronDown, ClipboardList, Trophy, Pencil, Trash2, X, Save, AlertTriangle, Calendar } from "lucide-react";
import { format, parseISO, isWithinInterval, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfYear, endOfYear } from "date-fns";
import { cn } from "@/lib/utils";
import { updateServiceHistory, deleteServiceHistory } from "@/lib/actions";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ServiceLogTableProps {
    history: ServiceHistory[];
    vehicles: Vehicle[];
}

type SortKey = keyof ServiceHistory | 'description';
type DateRange = 'all' | 'week' | 'month' | 'year';

export function ServiceLogTable({ history, vehicles }: ServiceLogTableProps) {
    const [search, setSearch] = useState("");
    const [filterType, setFilterType] = useState<string>("all");
    const [dateRange, setDateRange] = useState<DateRange>("all");
    const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({
        key: 'serviceDate',
        direction: 'desc'
    });

    // Formatting Helpers
    const formatCost = (val: number | undefined) => val ? `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '-';

    // Edit State
    const [editingLog, setEditingLog] = useState<ServiceHistory | null>(null);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState<number | null>(null); // row number

    // Helper to get Vehicle details
    const getVehicle = (unitId: string) => vehicles.find(v => v.unitId === unitId);

    // sorting handler
    const handleSort = (key: SortKey) => {
        setSortConfig(current => ({
            key,
            direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
        }));
    };

    // Auto-Tagging Logic
    const getServiceTags = (notes: string) => {
        const lower = notes.toLowerCase();
        const tags = [];
        if (lower.includes('oil') || lower.includes('filter')) tags.push({ label: 'OIL', color: 'bg-amber-100 text-amber-700 border border-amber-200' });
        if (lower.includes('tire') || lower.includes('flat')) tags.push({ label: 'TIRES', color: 'bg-stone-100 text-stone-700 border border-stone-200' });
        if (lower.includes('brake') || lower.includes('pad') || lower.includes('rotor')) tags.push({ label: 'BRAKES', color: 'bg-red-100 text-red-700 border border-red-200' });
        if (lower.includes('battery') || lower.includes('start') || lower.includes('electric')) tags.push({ label: 'ELEC', color: 'bg-yellow-100 text-yellow-700 border border-yellow-200' });
        if (lower.includes('hydraulic') || lower.includes('hose') || lower.includes('ram') || lower.includes('cyl')) tags.push({ label: 'HYD', color: 'bg-cyan-100 text-cyan-700 border border-cyan-200' });
        if (lower.includes('inspection') || lower.includes('check')) tags.push({ label: 'INSP', color: 'bg-green-100 text-green-700 border border-green-200' });
        return tags;
    };

    // Filter Logic
    const filteredHistory = history.filter(item => {
        const vehicle = getVehicle(item.unitId);
        const searchLower = search.toLowerCase();

        // Search
        const matchesSearch =
            item.unitId.toLowerCase().includes(searchLower) ||
            item.notes.toLowerCase().includes(searchLower) ||
            (vehicle?.description || "").toLowerCase().includes(searchLower);

        if (!matchesSearch) return false;

        // Type Filter
        if (filterType !== "all" && vehicle?.type !== filterType) return false;

        // Date Filter
        if (dateRange !== 'all') {
            if (!item.serviceDate) return false;
            const date = parseISO(item.serviceDate);
            if (isNaN(date.getTime())) return false;

            const now = new Date();
            let start, end;

            switch (dateRange) {
                case 'week':
                    start = startOfWeek(now);
                    end = endOfWeek(now);
                    break;
                case 'month':
                    start = startOfMonth(now);
                    end = endOfMonth(now);
                    break;
                case 'year':
                    start = startOfYear(now);
                    end = endOfYear(now);
                    break;
            }

            if (start && end && !isWithinInterval(date, { start, end })) return false;
        }

        return true;
    }).sort((a, b) => {
        const { key, direction } = sortConfig;

        let valA: any = a[key as keyof ServiceHistory];
        let valB: any = b[key as keyof ServiceHistory];

        // Handle description special case
        if (key === 'description') {
            valA = getVehicle(a.unitId)?.description || '';
            valB = getVehicle(b.unitId)?.description || '';
        }

        // Handle Dates
        if (key === 'serviceDate') {
            valA = valA ? new Date(valA).getTime() : 0;
            valB = valB ? new Date(valB).getTime() : 0;
        }

        // Handle Strings
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return direction === 'asc' ? -1 : 1;
        if (valA > valB) return direction === 'asc' ? 1 : -1;
        return 0;
    });

    // Actions
    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (editingLog) {
            await updateServiceHistory(editingLog);
            setEditingLog(null);
            // Ideally trigger refresh, page will invalidate
        }
    };

    const handleDelete = async (row: number) => {
        if (!row) return;
        console.log("Attempting to delete row:", row);
        try {
            await deleteServiceHistory(row);
            setIsDeleteConfirmOpen(null);
        } catch (error) {
            console.error("Delete failed:", error);
            alert("Failed to delete log entry. Check console for details.");
        }
    };

    const handleExport = async () => {
        const doc = new jsPDF();
        const RUSTY_GREEN: [number, number, number] = [41, 81, 53];

        // 1. Logo Handling
        try {
            const logoResponse = await fetch('/logo.png');
            const logoBlob = await logoResponse.blob();
            const logoBase64 = await new Promise<string>((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result as string);
                reader.readAsDataURL(logoBlob);
            });
            doc.addImage(logoBase64, 'PNG', 14, 10, 40, 20); // Adjust dims as needed
        } catch (e) {
            console.warn("Logo load failed", e);
        }

        // 2. Header Info (RUSTY OAK NURSERY, LTD)
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text('RUSTY OAK NURSERY, LTD', 60, 18);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text('1547 Marks Rd. Valley City, OH 44280', 60, 24);
        doc.text('Office: (330) 225-7704 | Fax: (330) 273-3834', 60, 30);

        // 3. Title & Filter Info
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...RUSTY_GREEN);
        doc.text("SERVICE LOG REPORT", 14, 45);

        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.setFont('helvetica', 'normal');
        const dateStr = format(new Date(), 'MMM d, yyyy HH:mm');
        doc.text(`Generated: ${dateStr}`, 14, 52);
        doc.text(`Filter: ${filterType !== 'all' ? filterType : 'All Types'} | Range: ${dateRange} | Records: ${filteredHistory.length}`, 14, 58);

        // 4. Table
        const tableData = filteredHistory.map(item => {
            const v = getVehicle(item.unitId);
            return [
                item.serviceDate ? format(parseISO(item.serviceDate), 'yyyy-MM-dd') : 'N/A',
                item.unitId,
                v?.description || '',
                item.reading || '-',
                item.notes || '',
                item.cost ? `$${item.cost.toFixed(2)}` : '-'
            ];
        });

        autoTable(doc, {
            head: [['Date', 'Unit ID', 'Description', 'Reading', 'Notes', 'Cost']],
            body: tableData,
            startY: 65,
            styles: { fontSize: 9, cellPadding: 3 },
            headStyles: { fillColor: RUSTY_GREEN, textColor: 255, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [240, 245, 240] }, // Light green tint
            columnStyles: {
                0: { cellWidth: 25 },
                1: { cellWidth: 25, fontStyle: 'bold' },
                2: { cellWidth: 40 },
                3: { cellWidth: 25 },
                4: { cellWidth: 'auto' },
                5: { cellWidth: 25, halign: 'right' }
            },
            didDrawPage: (data: any) => {
                const pageCount = doc.getNumberOfPages();
                doc.setFontSize(8);
                doc.setTextColor(150);
                doc.text(`Page ${pageCount}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
            }
        });

        doc.save(`service-log-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    };

    // Services This Month (Metric)
    const thisMonthCount = filteredHistory.filter(item => {
        if (!item.serviceDate) return false;
        const date = parseISO(item.serviceDate);
        return !isNaN(date.getTime()) && isWithinInterval(date, { start: startOfMonth(new Date()), end: endOfMonth(new Date()) });
    }).length;

    const DateFilterButton = ({ range, label }: { range: DateRange, label: string }) => (
        <button
            onClick={() => setDateRange(range)}
            className={cn(
                "px-3 py-1.5 text-sm font-medium transition-colors border-r last:border-r-0 first:rounded-l-md last:rounded-r-md border-gray-200",
                dateRange === range
                    ? "bg-blue-100 text-blue-700 font-bold"
                    : "bg-white text-gray-600 hover:bg-gray-50"
            )}
        >
            {label}
        </button>
    );

    const SortableHeader = ({ label, sortKey, align = 'left' }: { label: string, sortKey: SortKey, align?: 'left' | 'right' }) => (
        <th
            className={cn("px-6 py-3 cursor-pointer hover:bg-gray-100 transition-colors select-none", align === 'right' ? "text-right" : "text-left")}
            onClick={() => handleSort(sortKey)}
        >
            <div className={cn("flex items-center gap-1", align === 'right' && "justify-end")}>
                {label}
                {sortConfig.key === sortKey && (
                    sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                )}
            </div>
        </th>
    );

    return (
        <div className="space-y-4">
            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center">

                {/* Search */}
                <div className="relative w-full xl:w-96 shrink-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search logs..."
                        className="w-full pl-10 pr-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {/* Filters Group */}
                <div className="flex flex-col sm:flex-row gap-4 w-full xl:w-auto overflow-x-auto">
                    <select
                        className="px-3 py-2 border rounded-md bg-gray-50 text-sm font-medium"
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                    >
                        <option value="all">All Vehicle Types</option>
                        <option value="Truck">Trucks</option>
                        <option value="Trailer">Trailers</option>
                        <option value="Skid Loader">Skid Loaders</option>
                        <option value="Car">Cars</option>
                        <option value="UTV">UTVs</option>
                    </select>

                    <div className="flex border border-gray-200 rounded-md shrink-0">
                        <DateFilterButton range="week" label="Week" />
                        <DateFilterButton range="month" label="Month" />
                        <DateFilterButton range="year" label="Year" />
                        <DateFilterButton range="all" label="All Time" />
                    </div>

                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 text-sm font-medium whitespace-nowrap"
                    >
                        <Printer className="w-4 h-4" />
                        Preview / Print
                    </button>
                </div>
            </div>

            {/* Stats Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex justify-between items-center">
                    <div>
                        <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">Total Records</div>
                        <div className="text-2xl font-bold text-blue-900">{filteredHistory.length}</div>
                    </div>
                    <ClipboardList className="w-8 h-8 text-blue-200" />
                </div>
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 flex justify-between items-center">
                    <div>
                        <div className="text-xs font-bold text-purple-600 uppercase tracking-wider">in Current View</div>
                        <div className="text-2xl font-bold text-purple-900">{thisMonthCount}</div>
                    </div>
                    <Calendar className="w-8 h-8 text-purple-200" />
                </div>

                {/* Frequent Flyers Widget */}
                <div className="bg-orange-50 p-4 rounded-lg border border-orange-100 col-span-1 md:col-span-2 flex flex-col justify-center">
                    <div className="flex justify-between items-start mb-2">
                        <div className="text-xs font-bold text-orange-600 uppercase tracking-wider">Frequent Flyers (Top 3)</div>
                        <Trophy className="w-4 h-4 text-orange-300" />
                    </div>
                    <div className="flex gap-4">
                        {Object.entries(filteredHistory.reduce((acc, item) => {
                            acc[item.unitId] = (acc[item.unitId] || 0) + 1;
                            return acc;
                        }, {} as Record<string, number>))
                            .sort(([, a], [, b]) => b - a)
                            .slice(0, 3)
                            .map(([unitId, count], i) => (
                                <div key={unitId} className="flex items-center gap-2">
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-yellow-400 text-yellow-900' :
                                        i === 1 ? 'bg-gray-300 text-gray-800' :
                                            'bg-orange-200 text-orange-800'
                                        }`}>
                                        {i + 1}
                                    </div>
                                    <div>
                                        <div className="font-bold text-gray-900 text-sm">{unitId}</div>
                                        <div className="text-[10px] text-gray-500 font-medium">{count} visits</div>
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-medium">
                            <tr>
                                <SortableHeader label="Date" sortKey="serviceDate" />
                                <SortableHeader label="Vehicle" sortKey="unitId" />
                                <SortableHeader label="Description" sortKey="description" />
                                <SortableHeader label="Reading" sortKey="reading" />
                                <th className="px-6 py-3">Notes</th>
                                <SortableHeader label="Cost" sortKey="cost" align="right" />
                                <th className="px-6 py-3 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredHistory.length > 0 ? (
                                filteredHistory.map((item, idx) => {
                                    const v = getVehicle(item.unitId);
                                    return (
                                        <tr key={idx} className="hover:bg-gray-50/50 transition-colors group">
                                            <td className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap">
                                                {item.serviceDate && !isNaN(new Date(item.serviceDate).getTime())
                                                    ? format(parseISO(item.serviceDate), 'MMM d, yyyy')
                                                    : 'N/A'}
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="font-bold text-gray-800 group-hover:text-primary transition-colors">{item.unitId}</span>
                                            </td>
                                            <td className="px-6 py-4 text-gray-600 max-w-xs truncate" title={v?.description}>
                                                {v?.description || "Unknown Vehicle"}
                                            </td>
                                            <td className="px-6 py-4 font-mono text-xs text-gray-500">
                                                {item.reading}
                                            </td>
                                            <td className="px-6 py-4 max-w-md">
                                                <div className="flex flex-wrap gap-1 mb-1">
                                                    {getServiceTags(item.notes).map((tag, i) => (
                                                        <span key={i} className={cn("px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider", tag.color)}>
                                                            {tag.label}
                                                        </span>
                                                    ))}
                                                </div>
                                                <div className="truncate text-gray-600" title={item.notes}>{item.notes}</div>
                                            </td>
                                            <td className="px-6 py-4 text-right font-medium text-gray-900">
                                                {formatCost(item.cost)}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => setEditingLog(item)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors">
                                                        <Pencil className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={() => setIsDeleteConfirmOpen(item.row || null)} className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-gray-400 italic">
                                        No logs found matching your filters.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* EDIT MODAL */}
            {editingLog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in zoom-in-95">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="font-bold text-gray-900">Edit Log Entry</h3>
                            <button onClick={() => setEditingLog(null)} className="text-gray-400 hover:text-gray-600"><X className="w-5 h-5" /></button>
                        </div>
                        <form onSubmit={handleUpdate} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Date</label>
                                    <input
                                        type="date"
                                        className="w-full p-2 border rounded-md"
                                        value={editingLog.serviceDate}
                                        onChange={e => setEditingLog({ ...editingLog, serviceDate: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Unit ID</label>
                                    <input
                                        className="w-full p-2 border rounded-md bg-gray-50 font-bold"
                                        value={editingLog.unitId}
                                        readOnly // Keeping Unit ID read-only for now to avoid complexity with vehicle linking? Or allow edit? Better read-only to be safe.
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Description / Notes</label>
                                <textarea
                                    rows={3}
                                    className="w-full p-2 border rounded-md"
                                    value={editingLog.notes}
                                    onChange={e => setEditingLog({ ...editingLog, notes: e.target.value })}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Cost ($)</label>
                                    <input
                                        type="number" step="0.01"
                                        className="w-full p-2 border rounded-md"
                                        value={editingLog.cost || ''}
                                        onChange={e => setEditingLog({ ...editingLog, cost: parseFloat(e.target.value) || 0 })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Reading</label>
                                    <input
                                        className="w-full p-2 border rounded-md"
                                        value={editingLog.reading || ''}
                                        onChange={e => setEditingLog({ ...editingLog, reading: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="pt-2 flex justify-end gap-2">
                                <button type="button" onClick={() => setEditingLog(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md font-medium">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-md font-bold hover:bg-blue-700 flex items-center gap-2">
                                    <Save className="w-4 h-4" /> Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DELETE CONFIRMATION */}
            {isDeleteConfirmOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 p-6 text-center">
                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-600">
                            <AlertTriangle className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Log Entry?</h3>
                        <p className="text-gray-500 text-sm mb-6">This action cannot be undone. This record will be permanently removed from the service history.</p>
                        <div className="flex gap-3 justify-center">
                            <button onClick={() => setIsDeleteConfirmOpen(null)} className="px-5 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200 transition-colors">Cancel</button>
                            <button onClick={() => handleDelete(isDeleteConfirmOpen)} className="px-5 py-2.5 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-colors">Delete Forever</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
