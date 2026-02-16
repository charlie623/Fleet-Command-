import { Vehicle, VehicleStatus, VehicleType } from "@/types/vehicle";
import { calculateFleetStatus, getDisplayUnitId } from "@/lib/fleet-logic";
import { BadgeCheck, AlertTriangle, XCircle, Clock, ChevronRight, Search, ArrowUpDown, ArrowUp, ArrowDown, Download, Edit, Trash2, Archive, Filter, RotateCcw, Wrench, Printer, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { generateFleetReport } from "@/lib/pdf-generator";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface FleetTableProps {
    vehicles: Vehicle[];
    isLoading: boolean;
    filter: 'all' | 'overdue' | 'soon' | 'service' | 'decommissioned';
    typeFilter: VehicleType[]; // Changed to Array
    searchQuery: string;
    onSearchChange: (query: string) => void;
    onEdit: (vehicle: Vehicle) => void;
    onDelete: (row: number) => void;
    onHistory: (unitId: string) => void; // Add History Handler
    onDecommission: (vehicle: Vehicle) => void;
    onRestore: (vehicle: Vehicle) => void;
    onService: (vehicle: Vehicle) => void;
    onTypeFilterChange: (types: VehicleType[]) => void; // Changed to Array Handler
}

type SortField = 'unitId' | 'description' | 'plate' | 'registrationExpiry' | 'serviceStatus' | 'currentReading' | 'status';
type SortDirection = 'asc' | 'desc';

export function FleetTable({
    vehicles,
    isLoading,
    filter,
    typeFilter,
    searchQuery,
    onSearchChange,
    onEdit,
    onDelete,
    onHistory,
    onDecommission,
    onRestore,
    onService,
    onTypeFilterChange
}: FleetTableProps) {
    const router = useRouter();
    const [sortField, setSortField] = useState<SortField>('unitId');
    const [sortDir, setSortDir] = useState<SortDirection>('asc');

    // 1. Calculate Status
    const data = vehicles.map(v => calculateFleetStatus(v));

    // 2. Filter
    const filtered = data.filter(item => {
        // Status Filter (Active vs Decommissioned)
        const isDecommissioned = item.vehicle.status && item.vehicle.status !== 'Active';

        if (filter === 'decommissioned') {
            if (!isDecommissioned) return false;
        } else {
            if (isDecommissioned) return false;
        }

        // Type Filter (Multi-Select)
        if (typeFilter.length > 0 && !typeFilter.includes(item.vehicle.type)) {
            return false;
        }

        // Text Search
        const search = searchQuery.toLowerCase();
        const displayId = getDisplayUnitId(item.vehicle).toLowerCase();

        const textMatch =
            displayId.includes(search) ||
            item.vehicle.unitId.toLowerCase().includes(search) ||
            item.vehicle.description.toLowerCase().includes(search) ||
            (item.vehicle.vin && item.vehicle.vin.toLowerCase().includes(search));

        if (!textMatch) return false;

        // Status Sub-Filters
        if (filter === 'overdue') return item.isOverdue;
        if (filter === 'soon') return item.isDueSoon;
        if (filter === 'service') return item.needsService;
        return true;
    });

    // Toggle Helper
    const toggleType = (type: VehicleType) => {
        if (typeFilter.includes(type)) {
            onTypeFilterChange(typeFilter.filter(t => t !== type));
        } else {
            onTypeFilterChange([...typeFilter, type]);
        }
    };

    const isAllSelected = typeFilter.length === 0;

    // 3. Sort
    const sorted = [...filtered].sort((a, b) => {
        let valA: any = '';
        let valB: any = '';

        switch (sortField) {
            case 'unitId':
                valA = getDisplayUnitId(a.vehicle);
                valB = getDisplayUnitId(b.vehicle);
                return sortDir === 'asc'
                    ? valA.localeCompare(valB, undefined, { numeric: true, sensitivity: 'base' })
                    : valB.localeCompare(valA, undefined, { numeric: true, sensitivity: 'base' });
            case 'description':
                valA = a.vehicle.description; valB = b.vehicle.description; break;
            case 'plate':
                valA = a.vehicle.plate || ''; valB = b.vehicle.plate || ''; break;
            case 'registrationExpiry':
                valA = a.vehicle.registrationExpiry || '9999-99-99'; valB = b.vehicle.registrationExpiry || '9999-99-99'; break;
            case 'serviceStatus':
                const getWeight = (s: VehicleStatus) => {
                    if (s.needsService) return 3;
                    if (s.isOverdue) return 2;
                    if (s.isDueSoon) return 1;
                    return 0;
                };
                valA = getWeight(a); valB = getWeight(b); break;
            case 'currentReading':
                valA = a.vehicle.type === 'Skid Loader' ? a.vehicle.currentHours : a.vehicle.currentMiles;
                valB = b.vehicle.type === 'Skid Loader' ? b.vehicle.currentHours : b.vehicle.currentMiles;
                break;
            case 'status':
                valA = a.vehicle.status || 'Active'; valB = b.vehicle.status || 'Active'; break;
        }

        if (typeof valA === 'string' && typeof valB === 'string') {
            return sortDir === 'asc'
                ? valA.localeCompare(valB, undefined, { numeric: true })
                : valB.localeCompare(valA, undefined, { numeric: true });
        }
        if (valA < valB) return sortDir === 'asc' ? -1 : 1;
        if (valA > valB) return sortDir === 'asc' ? 1 : -1;
        return 0;
    });

    const handleSort = (field: SortField) => {
        if (sortField === field) setSortDir(prev => prev === 'asc' ? 'desc' : 'asc');
        else { setSortField(field); setSortDir('asc'); }
    };

    // ... imports

    // ... inside component
    const handleExport = () => {
        // Prepare data with status already calculated in 'sorted' (which is actually filtered objects wrapper)
        // Wait, 'sorted' variable in FleetTable holds { vehicle, ...status } objects?
        // Let's check the map structure in the existing code.
        // Yes: const data = vehicles.map(v => calculateFleetStatus(v)); -> const filtered = data.filter... -> const sorted = [...filtered].sort...
        // So 'sorted' is exactly what we need.

        generateFleetReport(sorted, `Fleet Report - ${filter === 'all' ? 'Active Fleet' : filter.toUpperCase()}`);
    };

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortField !== field) return <ArrowUpDown className="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-50 ml-1 inline-block" />;
        return sortDir === 'asc' ? <ArrowUp className="w-4 h-4 text-primary ml-1 inline-block" /> : <ArrowDown className="w-4 h-4 text-primary ml-1 inline-block" />;
    };

    const Th = ({ field, label, right = false }: { field: SortField, label: string, right?: boolean }) => (
        <th className={cn("px-6 py-3 cursor-pointer hover:bg-gray-100 transition-colors select-none group whitespace-nowrap", right && "text-right")} onClick={() => handleSort(field)}>
            <div className={cn("flex items-center gap-1", right && "justify-end")}>{label} <SortIcon field={field} /></div>
        </th>
    );

    const TypeButton = ({ type, label }: { type: VehicleType | 'All', label: string }) => {
        const isActive = type === 'All'
            ? typeFilter.length === 0
            : typeFilter.includes(type as VehicleType) && typeFilter.length === 1;

        return (
            <button
                onClick={() => {
                    if (type === 'All') onTypeFilterChange([]);
                    else onTypeFilterChange([type as VehicleType]);
                }}
                className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-bold transition-all border",
                    isActive
                        ? "bg-gray-800 text-white border-gray-800"
                        : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                )}
            >
                {label}
            </button>
        );
    };

    return (
        <div className="bg-white dark:bg-slate-900 rounded-lg shadow-sm border border-gray-200 dark:border-slate-800 overflow-hidden flex flex-col">
            {/* Header / Controls */}
            <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex flex-col gap-4">

                {/* Top Row: Title + Search */}
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
                        <h2 className="text-lg font-semibold text-gray-700 dark:text-slate-200 flex items-center gap-2">
                            {filter === 'decommissioned' ? "Archive (Decommissioned)" : "Active Fleet"}
                            <span className="px-2 py-0.5 bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 rounded-full text-xs font-bold">{sorted.length}</span>
                        </h2>
                        <button
                            onClick={handleExport}
                            className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 rounded-full text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                            title="Print PDF Report"
                        >
                            <Printer className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Print PDF</span>
                        </button>
                    </div>
                    <div className="relative w-full sm:w-auto">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input type="text" placeholder="Search fleet..." value={searchQuery} onChange={(e) => onSearchChange(e.target.value)} className="w-full sm:w-64 pl-9 pr-4 py-2 border border-gray-300 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent" />
                    </div>
                </div>

                {/* Filter Row */}
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                    <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 w-full sm:w-auto">
                        <button
                            onClick={() => onTypeFilterChange([])}
                            className={cn(
                                "px-3 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap",
                                isAllSelected
                                    ? "bg-slate-800 dark:bg-primary text-white"
                                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                            )}
                        >
                            All Types
                        </button>
                        {(['Truck', 'Trailer', 'Car', 'Skid Loader', 'UTV'] as VehicleType[]).map((type) => (
                            <button
                                key={type}
                                onClick={() => toggleType(type)}
                                className={cn(
                                    "px-3 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap flex items-center gap-1",
                                    typeFilter.includes(type)
                                        ? "bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-foreground border border-primary/20 dark:border-primary/30"
                                        : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                                )}
                            >
                                {/* Simple Logic for Checkmark */}
                                {typeFilter.includes(type) && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-1" />}
                                {type}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-slate-300 font-medium">
                        <tr>
                            <Th field="unitId" label="Unit ID" />
                            <Th field="description" label="Description" />
                            <Th field="plate" label="Plate / VIN" />
                            {filter === 'decommissioned' ? (
                                <>
                                    <Th field="status" label="Status" />
                                    <th className="px-6 py-3">Decommissioned</th>
                                </>
                            ) : (
                                <>
                                    <Th field="registrationExpiry" label="Registration" />
                                    <Th field="serviceStatus" label="Service Status" />
                                    <Th field="currentReading" label="Current Reading" />
                                </>
                            )}
                            <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {isLoading ? (
                            <tr><td colSpan={7} className="text-center py-8 text-gray-500">Loading fleet data...</td></tr>
                        ) : sorted.length === 0 ? (
                            <tr><td colSpan={7} className="text-center py-8 text-gray-500">No vehicles found.</td></tr>
                        ) : (
                            sorted.map(({ vehicle, isOverdue, isDueSoon, needsService, serviceDetail, serviceInterval }) => {
                                // Determine Row Background
                                let rowClass = "hover:bg-gray-50 dark:hover:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800/50";
                                if (filter !== 'decommissioned') {
                                    if (isOverdue) rowClass = "bg-red-50 dark:bg-red-900/10 hover:bg-red-100 dark:hover:bg-red-900/20 border-b border-red-100 dark:border-red-900/20";
                                    else if (isDueSoon) rowClass = "bg-yellow-50 dark:bg-yellow-900/10 hover:bg-yellow-100 dark:hover:bg-yellow-900/20 border-b border-yellow-100 dark:border-yellow-900/20";
                                    else if (needsService) rowClass = "bg-blue-50 dark:bg-blue-900/10 hover:bg-blue-100 dark:hover:bg-blue-900/20 border-b border-blue-100 dark:border-blue-900/20";
                                }

                                return (
                                    <tr key={`${vehicle.type}-${vehicle.unitId}`} className={cn("group transition-all", rowClass)}>
                                        <td className="px-6 py-3 font-bold text-gray-800 dark:text-slate-100 border-l-4 border-transparent group-hover:border-primary/50">
                                            <Link href={`/dashboard/fleet/${vehicle.unitId}`} className="flex items-center gap-2 hover:text-primary transition-colors">
                                                <span className="bg-gray-100 dark:bg-slate-800 px-2 py-0.5 rounded text-gray-600 dark:text-slate-300 text-xs">{getDisplayUnitId(vehicle).split('-')[0]}</span>
                                                <span className="text-lg">{vehicle.unitId}</span>
                                            </Link>
                                        </td>
                                        <td className="px-6 py-3">
                                            <div className="font-medium text-gray-900 dark:text-slate-100">{vehicle.description}</div>
                                            {filter === 'decommissioned' && vehicle.decommissionReason && <div className="text-xs text-red-500 font-bold">{vehicle.decommissionReason}</div>}
                                        </td>
                                        {/* ... Plate ... */}
                                        <td className="px-6 py-3">
                                            <div className="text-gray-900 dark:text-slate-100">{vehicle.plate || '-'}</div>
                                            <div className="text-xs text-gray-500 dark:text-slate-500 font-mono">{vehicle.vin || 'No VIN'}</div>
                                        </td>

                                        {filter === 'decommissioned' ? (
                                            <>
                                                <td className="px-6 py-3"><span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-bold">{vehicle.status}</span></td>
                                                <td className="px-6 py-3 text-gray-600 font-mono">{vehicle.decommissionDate || '-'}</td>
                                            </>
                                        ) : (
                                            <>
                                                {/* Reg */}
                                                <td className="px-6 py-3">
                                                    {vehicle.registrationExpiry ? (
                                                        <div className="flex items-center gap-2 text-gray-700 dark:text-slate-200">
                                                            <span>{format(parseISO(vehicle.registrationExpiry), 'MMM d, yyyy')}</span>
                                                            {isOverdue && <span className="bg-red-100 text-red-700 text-[10px] px-1.5 py-0.5 rounded-full font-bold">EXP</span>}
                                                            {isDueSoon && <span className="bg-yellow-100 text-yellow-800 text-[10px] px-1.5 py-0.5 rounded-full font-bold">SOON</span>}
                                                        </div>
                                                    ) : <span className="text-gray-400">-</span>}
                                                </td>
                                                {/* Service */}
                                                <td className="px-6 py-3">
                                                    <div className={cn("flex flex-col gap-1", needsService ? "text-blue-600 dark:text-blue-400" : "text-gray-600 dark:text-slate-300")}>
                                                        {/* Full Interval String */}
                                                        <span className="text-xs font-medium">{serviceInterval || '-'}</span>

                                                        {/* Due Badge */}
                                                        {needsService && (
                                                            <span className="flex items-center gap-1 text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200 px-1.5 py-0.5 rounded w-fit font-bold">
                                                                <Clock className="w-3 h-3" /> {serviceDetail}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                {/* Reading */}
                                                <td className="px-6 py-3 text-gray-700 dark:text-slate-200 font-mono">
                                                    {vehicle.type === 'Skid Loader' ? <span>{vehicle.currentHours.toLocaleString()} hrs</span> : <span>{vehicle.currentMiles.toLocaleString()} mi</span>}
                                                </td>
                                            </>
                                        )}

                                        <td className="px-6 py-3 text-right">
                                            <div className="flex justify-end gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                                {filter === 'decommissioned' ? (
                                                    <>
                                                        <button onClick={() => onRestore && onRestore(vehicle)} title="Restore to Active" className="p-1.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded"><RotateCcw className="w-4 h-4" /></button>
                                                        <button onClick={() => vehicle.row && onDelete(vehicle.row)} title="Delete Forever" className="p-1.5 text-gray-600 hover:text-red-900 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <button onClick={() => router.push(`/dashboard/schedule?unitId=${vehicle.unitId}&task=Service%20Required`)} title="Schedule Service" className="p-1.5 text-gray-600 hover:text-purple-600 hover:bg-purple-50 rounded"><Calendar className="w-4 h-4" /></button>
                                                        <button onClick={() => onService && onService(vehicle)} title="Quick Service" className="p-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded"><Wrench className="w-4 h-4" /></button>
                                                        <button onClick={() => onEdit(vehicle)} title="Edit" className="p-1.5 text-gray-600 hover:text-yellow-600 hover:bg-yellow-50 rounded"><Edit className="w-4 h-4" /></button>
                                                        <button onClick={() => onHistory(vehicle.unitId)} title="History" className="p-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded"><Download className="w-4 h-4" /></button>
                                                        <button onClick={() => onDecommission(vehicle)} title="Decommission" className="p-1.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded"><Archive className="w-4 h-4" /></button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div >
    );
}
