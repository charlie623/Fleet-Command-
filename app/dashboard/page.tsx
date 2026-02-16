"use client";

import { useEffect, useState, useRef } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import { FleetTable } from "@/components/dashboard/FleetTable";
import { VehicleFormModal } from "@/components/dashboard/VehicleFormModal";
import { ServiceHistoryModal } from "@/components/dashboard/ServiceHistoryModal";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { VehicleCard } from "@/components/dashboard/VehicleCard";
import { FleetHealthPieChart } from "@/components/dashboard/FleetHealthChart";
import { Vehicle, ServiceHistory, VehicleType } from "@/types/vehicle";
import { getVehicles, createVehicle, updateVehicle, deleteVehicle, logServiceHistory, getServiceHistory, deleteServiceHistory } from "@/lib/actions";
import { calculateFleetStatus } from "@/lib/fleet-logic";
import { PlusCircle, Settings, Loader2, X, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { DecommissionModal } from "@/components/dashboard/DecommissionModal";
import { ServiceModal } from "@/components/dashboard/ServiceModal";
import { normalizeUnitIds, cleanupDescriptions } from "@/lib/actions-tools";

// ... existing imports ...

export default function DashboardPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);

    // Filter State
    const [filter, setFilter] = useState<'all' | 'overdue' | 'soon' | 'service' | 'decommissioned'>('all');
    const [typeFilter, setTypeFilter] = useState<VehicleType[]>([]); // Array for Multi-Select
    const [search, setSearch] = useState("");

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

    // Decommission State
    const [decommissionModalOpen, setDecommissionModalOpen] = useState(false);
    const [decommissionTarget, setDecommissionTarget] = useState<Vehicle | null>(null);

    // Stats
    const [stats, setStats] = useState({ total: 0, overdue: 0, soon: 0, service: 0 });

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getVehicles();
            setVehicles(data);

            // Calculate Stats (Only active vehicles)
            const activeVehicles = data.filter(v => !v.status || v.status === 'Active');

            setStats({
                total: activeVehicles.length,
                overdue: activeVehicles.filter(v => calculateFleetStatus(v).isOverdue).length,
                soon: activeVehicles.filter(v => calculateFleetStatus(v).isDueSoon).length,
                service: activeVehicles.filter(v => calculateFleetStatus(v).needsService).length
            });

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    // ... existing handlers ...

    const handleDecommissionClick = (vehicle: Vehicle) => {
        setDecommissionTarget(vehicle);
        setDecommissionModalOpen(true);
    };

    const handleDecommissionConfirm = async (vehicle: Vehicle, reason: string, date: string, notes: string) => {
        await updateVehicle({
            ...vehicle,
            status: reason === 'Sold' ? 'Sold' : reason === 'Wrecked' ? 'Wrecked' : 'Inactive',
            decommissionDate: date,
            decommissionReason: reason,
            serviceNotes: notes ? `[Decommissioned: ${notes}]` : vehicle.serviceNotes
        });
        await loadData();
    };

    // Service Modal State
    const [serviceModalOpen, setServiceModalOpen] = useState(false);
    const [serviceTarget, setServiceTarget] = useState<Vehicle | null>(null);

    const handleServiceClick = (vehicle: Vehicle) => {
        setServiceTarget(vehicle);
        setServiceModalOpen(true);
    };

    const handleServiceConfirm = async (vehicle: Vehicle, date: string, reading: number, notes: string, cost: number, gallons?: number, price?: number) => {
        // 1. Update Vehicle Stats
        const isSkid = vehicle.type === 'Skid Loader';

        await updateVehicle({
            ...vehicle,
            lastServicedDate: date,
            lastServicedMiles: isSkid ? vehicle.lastServicedMiles : reading, // If skid, miles don't change
            lastServicedHours: isSkid ? reading : vehicle.lastServicedHours, // If truck, hours don't change
            currentMiles: isSkid ? vehicle.currentMiles : reading,
            currentHours: isSkid ? reading : vehicle.currentHours,
            serviceNotes: notes
        });

        // 2. Log History
        await logServiceHistory({
            timestamp: new Date().toISOString(),
            unitId: vehicle.unitId,
            serviceDate: date,
            reading: isSkid ? `${reading} hrs` : `${reading} mi`,
            notes: notes,
            cost: cost,
            gallons,
            pricePerGallon: price
        });

        await loadData();
    };

    const handleRestoreConfirm = async (vehicle: Vehicle) => {
        await updateVehicle({
            ...vehicle,
            status: 'Active',
            decommissionDate: '',
            decommissionReason: '',
            serviceNotes: vehicle.serviceNotes
        });
        await loadData();
    };




    useEffect(() => {
        loadData();
    }, []);

    const handleCreate = () => {
        setEditingVehicle(null);
        setIsModalOpen(true);
    };

    const handleEdit = (v: Vehicle) => {
        setEditingVehicle(v);
        setIsModalOpen(true);
    };

    // State for History Modal
    const [historyModalOpen, setHistoryModalOpen] = useState(false);
    const [historyData, setHistoryData] = useState<ServiceHistory[]>([]);
    const [historyUnitId, setHistoryUnitId] = useState("");

    // State for Delete Confirmation
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<number | null>(null);

    const handleDeleteClick = (row: number) => {
        setDeleteRow(row);
        setDeleteConfirmOpen(true);
    };

    const handleDelete = async () => {
        if (deleteRow !== null) {
            await deleteVehicle(deleteRow);
            // Re-fetch to update local state since we are Client Component
            await loadData();
            setDeleteRow(null);
        }
    };

    const handleSubmit = async (data: Vehicle) => {
        // 1. Check logic for Service History logging
        let shouldLogHistory = false;
        let historyNote = data.serviceNotes || "";

        if (editingVehicle) {
            // Date changed?
            if (data.lastServicedDate !== editingVehicle.lastServicedDate) shouldLogHistory = true;
        } else {
            // New Vehicle - log ONLY if date provided
            if (data.lastServicedDate) {
                shouldLogHistory = true;
                if (!historyNote) historyNote = "Initial Entry";
            }
        }

        if (historyNote && historyNote.trim() !== "") shouldLogHistory = true;

        // 2. Save Vehicle
        if (editingVehicle) {
            await updateVehicle(data);
        } else {
            await createVehicle(data);
        }

        // 3. Log History if needed
        if (shouldLogHistory) {
            const reading = data.type === 'Skid Loader'
                ? `${data.lastServicedHours} hrs`
                : `${data.lastServicedMiles} mi`;

            const historyEntry: ServiceHistory = {
                timestamp: new Date().toISOString(),
                unitId: data.unitId,
                serviceDate: data.lastServicedDate || new Date().toISOString().split('T')[0],
                reading,
                notes: historyNote || "Service Date Updated"
            };
            await logServiceHistory(historyEntry);
        }

        loadData();
    };

    const handleHistoryClick = async (unitId: string) => {
        const history = await getServiceHistory(unitId);
        setHistoryData(history);
        setHistoryUnitId(unitId);
        setHistoryModalOpen(true);
    };

    const handleDeleteHistory = async (row: number) => {
        const vehicle = vehicles.find(v => v.unitId === historyUnitId);
        if (!vehicle) return;

        // 1. Check for Rollback (Smart Undo)
        const entryToDelete = historyData.find(h => h.row === row);
        if (entryToDelete && entryToDelete.serviceDate === vehicle.lastServicedDate) {
            // This looks like the latest service. Find the previous one.
            // Sort history descending
            const sorted = [...historyData].sort((a, b) => new Date(b.serviceDate).getTime() - new Date(a.serviceDate).getTime());
            const nextLatest = sorted.find(h => h.row !== row);

            let shouldRollback = false;
            let rollbackData: Partial<Vehicle> = {};

            if (nextLatest) {
                if (confirm(`Deleting the most recent log.\n\nRevert "${vehicle.unitId}" Last Serviced stats to previous entry (${nextLatest.serviceDate})?`)) {
                    const readingVal = parseInt(nextLatest.reading.replace(/\D/g, '')) || 0;
                    const isSkid = vehicle.type === 'Skid Loader';
                    rollbackData = {
                        lastServicedDate: nextLatest.serviceDate,
                        lastServicedMiles: isSkid ? vehicle.lastServicedMiles : readingVal,
                        lastServicedHours: isSkid ? readingVal : vehicle.lastServicedHours,
                        serviceNotes: nextLatest.notes
                    };
                    shouldRollback = true;
                }
            } else {
                // No remaining history
                if (confirm(`Deleting the only service log.\n\nClear "Last Serviced" stats for this vehicle?`)) {
                    rollbackData = {
                        lastServicedDate: "",
                        lastServicedMiles: 0,
                        lastServicedHours: 0,
                        serviceNotes: ""
                    };
                    shouldRollback = true;
                }
            }

            if (shouldRollback) {
                await updateVehicle({ ...vehicle, ...rollbackData });
            }
        }

        // 2. Delete the record
        await deleteServiceHistory(row);

        // 3. Refresh
        const newHistory = await getServiceHistory(historyUnitId);
        setHistoryData(newHistory);
        await loadData();
    };

    return (
        <div className="min-h-screen pb-20 bg-gray-50/30">

            <main className="container mx-auto px-4 py-8 max-w-7xl">
                {/* Stats & Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    {/* Left: KPI Cards (Takes up 2 cols on large) */}
                    <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <StatCard
                            label="Total Fleet" value={stats.total} type="total"
                            active={filter === 'all'} onClick={() => setFilter('all')}
                        />
                        <StatCard
                            label="Expired" value={stats.overdue} type="danger"
                            active={filter === 'overdue'} onClick={() => setFilter('overdue')}
                        />
                        <StatCard
                            label="Expiring Soon" value={stats.soon} type="warning"
                            active={filter === 'soon'} onClick={() => setFilter('soon')}
                        />
                        <StatCard
                            label="Needs Service" value={stats.service} type="info"
                            active={filter === 'service'} onClick={() => setFilter('service')}
                        />
                    </div>

                    {/* Right: Pie Chart (Takes up 1 col) */}
                    <div className="lg:col-span-1 h-full min-h-[300px]">
                        <FleetHealthPieChart vehicles={vehicles} />
                    </div>
                </div>

                {/* Action Bar */}
                {/* Action Bar & Tabs */}
                <div className="flex flex-col xl:flex-row justify-between items-end xl:items-center mb-6 gap-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full xl:w-auto">
                        <h2 className="text-2xl font-bold text-gray-800">Fleet Inventory</h2>

                        {/* Tabs */}
                        <div className="bg-gray-200/50 p-1 rounded-lg flex text-sm font-bold">
                            <button
                                onClick={() => setFilter('all')}
                                className={cn(
                                    "px-4 py-1.5 rounded-md transition-all",
                                    filter !== 'decommissioned' ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
                                )}
                            >
                                Active Fleet
                            </button>
                            <button
                                onClick={() => setFilter('decommissioned')}
                                className={cn(
                                    "px-4 py-1.5 rounded-md transition-all",
                                    filter === 'decommissioned' ? "bg-white text-gray-800 shadow-sm" : "text-gray-500 hover:text-gray-700 hover:bg-gray-200/50"
                                )}
                            >
                                Archive
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto">
                        <button
                            onClick={handleCreate}
                            className="flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-md font-bold hover:bg-green-800 transition shadow-sm w-full sm:w-auto justify-center"
                        >
                            <PlusCircle className="w-5 h-5" />
                            Add Vehicle
                        </button>
                    </div>
                </div>

                {/* Desktop View: Table */}
                <div className="hidden md:block">
                    <FleetTable
                        vehicles={vehicles}
                        isLoading={loading}
                        filter={filter}
                        typeFilter={typeFilter}
                        searchQuery={search}
                        onSearchChange={setSearch}
                        onEdit={handleEdit}
                        onDelete={handleDeleteClick}
                        onHistory={handleHistoryClick}
                        onDecommission={handleDecommissionClick}
                        onRestore={handleRestoreConfirm}
                        onService={handleServiceClick}
                        onTypeFilterChange={setTypeFilter}
                    />
                </div>

                {/* Mobile View: Cards */}
                <div className="md:hidden space-y-4">
                    {loading ? (
                        <div className="text-center py-10 text-gray-500">Loading Fleet...</div>
                    ) : (
                        vehicles
                            .map(v => ({ v, status: calculateFleetStatus(v) }))
                            .filter(({ status }) => {
                                const s = search.toLowerCase();
                                const textMatch = status.vehicle.unitId.toLowerCase().includes(s) ||
                                    status.vehicle.description.toLowerCase().includes(s);
                                if (!textMatch) return false;
                                if (filter === 'overdue') return status.isOverdue;
                                if (filter === 'soon') return status.isDueSoon;
                                if (filter === 'service') return status.needsService;
                                return true;
                            })
                            .map(({ v }) => (
                                <VehicleCard
                                    key={v.unitId}
                                    vehicle={v}
                                    onEdit={handleEdit}
                                    onDelete={handleDeleteClick}
                                    onHistory={handleHistoryClick}
                                />
                            ))
                    )}
                    {!loading && vehicles.length > 0 && (
                        <div className="text-center text-xs text-gray-400 mt-4">
                            Showing {filter === 'all' ? 'All' : filter} Vehicles
                        </div>
                    )}
                </div>

            </main>

            <VehicleFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSubmit={handleSubmit}
                initialData={editingVehicle}
                allVehicles={vehicles}
            />

            <ServiceHistoryModal
                isOpen={historyModalOpen}
                onClose={() => setHistoryModalOpen(false)}
                unitId={historyUnitId}
                history={historyData}
                onDelete={handleDeleteHistory}
            />

            <ConfirmationDialog
                isOpen={deleteConfirmOpen}
                onClose={() => setDeleteConfirmOpen(false)}
                onConfirm={handleDelete}
                title="Delete Vehicle"
                message="Are you sure you want to delete this vehicle? This action cannot be undone."
                confirmText="Delete Vehicle"
                isDangerous={true}
            />

            <DecommissionModal
                isOpen={decommissionModalOpen}
                onClose={() => setDecommissionModalOpen(false)}
                onConfirm={handleDecommissionConfirm}
                vehicle={decommissionTarget}
            />

            <ServiceModal
                isOpen={serviceModalOpen}
                onClose={() => setServiceModalOpen(false)}
                onConfirm={handleServiceConfirm}
                vehicle={serviceTarget}
            />
        </div>
    );
}
