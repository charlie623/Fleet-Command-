"use client";

import { useEffect, useState } from 'react';
import { Vehicle, WorkOrder, ServiceHistory } from '@/types/vehicle';
import { calculateFleetStatus } from '@/lib/fleet-logic';
import { cn } from '@/lib/utils';
import { X, AlertTriangle, Calendar, Wrench, FileText } from 'lucide-react';
import Link from 'next/link';
import { getVehicles, getWorkOrders, getServiceHistory } from '@/lib/actions';
import { MonitorList } from '@/components/monitor/MonitorList';
import { format, parseISO } from 'date-fns';
import FleetHealthChart from '@/components/monitor/FleetHealthChart';
import ShopStatusBarChart from '@/components/monitor/ShopStatusBarChart'; // Prepare for next step

interface MonitorDashboardProps {
    initialVehicles: Vehicle[];
    initialOrders: WorkOrder[];
}

export function MonitorDashboard({ initialVehicles, initialOrders }: MonitorDashboardProps) {
    const [vehicles, setVehicles] = useState<Vehicle[]>(initialVehicles);
    const [orders, setOrders] = useState<WorkOrder[]>(initialOrders);
    const [currentTime, setCurrentTime] = useState(new Date());

    // Modal State
    const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
    const [selectedUnitHistory, setSelectedUnitHistory] = useState<ServiceHistory[]>([]);

    // 1. Clock & Auto-Refresh Data (Every 5 min)
    useEffect(() => {
        // Removed initial fetch as it's now server-side
        const timeInterval = setInterval(() => setCurrentTime(new Date()), 1000);
        const dataInterval = setInterval(async () => {
            try {
                const refreshedVehicles = await getVehicles();
                setVehicles(refreshedVehicles);
                const refreshedOrders = await getWorkOrders(false);
                setOrders(refreshedOrders);
            } catch (e) {
                console.error("Monitor refresh failed", e);
            }
        }, 5 * 60 * 1000);
        return () => {
            clearInterval(timeInterval);
            clearInterval(dataInterval);
        };
    }, []);

    // Load history when modal opens
    useEffect(() => {
        if (selectedUnitId) {
            getServiceHistory(selectedUnitId).then(history => {
                // Sort by date desc and take top 3
                const sorted = history.sort((a, b) => new Date(b.serviceDate || '').getTime() - new Date(a.serviceDate || '').getTime()).slice(0, 3);
                setSelectedUnitHistory(sorted);
            });
        }
    }, [selectedUnitId]);

    // 2. Process Data for Lists
    const process = vehicles.map(v => calculateFleetStatus(v));

    const overdueData = process.filter(p => p.isOverdue).map(p => ({
        id: p.vehicle.unitId,
        title: `${p.vehicle.unitId} | ${p.vehicle.description}`,
        detail: `Expired: ${p.vehicle.registrationExpiry ? format(parseISO(p.vehicle.registrationExpiry), 'MMM d, yyyy') : 'N/A'}`
    }));

    const soonData = process.filter(p => p.isDueSoon).map(p => ({
        id: p.vehicle.unitId,
        title: `${p.vehicle.unitId} | ${p.vehicle.description}`,
        detail: `Expires: ${p.vehicle.registrationExpiry ? format(parseISO(p.vehicle.registrationExpiry), 'MMM d, yyyy') : 'N/A'}`
    }));

    const serviceData = process.filter(p => p.needsService).map(p => ({
        id: p.vehicle.unitId,
        title: `${p.vehicle.unitId} | ${p.vehicle.description}`,
        detail: p.serviceDetail || "Service Required"
    }));

    const scheduleData = orders.map(o => ({
        id: o.id,
        title: `${o.unitId} | ${o.task}`,
        detail: `${o.assignedTo ? `Assigned: ${o.assignedTo}` : 'Unassigned'} • Due: ${o.dueDate}`
    }));

    const stats = {
        total: vehicles.length,
        critical: overdueData.length,
        warning: soonData.length,
        schedule: orders.length
    };

    const handleCardClick = (id: string) => {
        // Resolve actual unit ID if passed ID is from work order (which might be UUID but list uses unitId mostly?)
        // Actually MonitorList items use unitId as ID for vehicle lists, but WorkOrder ID for schedule list.
        // We need to find the UNIT for the clicked item.
        let unitId = id;
        const potentialOrder = orders.find(o => o.id === id);
        if (potentialOrder) {
            unitId = potentialOrder.unitId;
        }
        setSelectedUnitId(unitId);
    };

    return (
        <div className="fixed inset-0 z-50 bg-monitor-bg text-white flex flex-col overflow-hidden font-sans">
            {/* Header / KPI Dashboard */}
            <div className="px-6 py-6 border-b border-gray-800 bg-gray-900/50 backdrop-blur shrink-0 grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* 1. Brand / Clock */}
                <div className="flex flex-col justify-between">
                    <div>
                        <h1 className="text-3xl font-black tracking-tight text-red-600 uppercase flex items-center gap-3">
                            <AlertTriangle className="w-8 h-8" />
                            The Watchtower
                        </h1>
                        <div className="text-gray-400 font-medium text-sm mt-1 uppercase tracking-widest">
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {currentTime.toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </div>
                    </div>
                    <Link href="/dashboard" className="inline-flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded text-xs font-bold uppercase tracking-wider transition-colors border border-gray-700 w-fit mt-4">
                        <X className="w-3 h-3" /> Exit to Admin
                    </Link>
                </div>

                {/* 2. KPIs */}
                <div className="lg:col-span-3 grid grid-cols-2 md:grid-cols-5 gap-4">
                    {/* Total Fleet */}
                    <div className="bg-gray-800/50 border border-gray-700 p-4 rounded-xl flex flex-col justify-center items-center">
                        <span className="text-4xl font-black text-white">{stats.total}</span>
                        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mt-1">Total Fleet</span>
                    </div>

                    {/* Shop Load */}
                    <div className="bg-purple-900/20 border border-purple-500/30 p-4 rounded-xl flex flex-col justify-center items-center">
                        <span className="text-4xl font-black text-purple-400">{stats.schedule}</span>
                        <span className="text-[10px] uppercase font-bold text-purple-300 tracking-wider mt-1">Shop Load</span>
                    </div>

                    {/* Down Units (Inactive) */}
                    <div className="bg-red-900/20 border border-red-500/30 p-4 rounded-xl flex flex-col justify-center items-center">
                        <span className="text-4xl font-black text-red-500">{vehicles.filter(v => v.status === 'Inactive' || v.status === 'Wrecked').length}</span>
                        <span className="text-[10px] uppercase font-bold text-red-400 tracking-wider mt-1">Down Units</span>
                    </div>

                    {/* Fleet Health Chart */}
                    <div className="bg-gray-800/50 border border-gray-700 p-2 rounded-xl relative overflow-hidden flex flex-col items-center justify-center">
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                            <div className="text-center">
                                <div className="text-lg font-bold text-white">{Math.round((vehicles.filter(v => v.status === 'Active').length / vehicles.length) * 100)}%</div>
                                <div className="text-[8px] uppercase text-gray-400 font-bold">Health</div>
                            </div>
                        </div>
                        <div className="w-full h-full z-10">
                            <FleetHealthChart vehicles={vehicles} />
                        </div>
                    </div>

                    {/* Shop Status Chart (New) */}
                    <div className="hidden md:block bg-gray-800/50 border border-gray-700 p-2 rounded-xl relative overflow-hidden">
                        <div className="absolute top-2 left-4 text-[10px] uppercase font-bold text-gray-400">Shop Flow</div>
                        <div className="w-full h-full pt-4">
                            <ShopStatusBarChart orders={orders} />
                        </div>
                    </div>
                </div>
            </div>

            {/* 4-Column List View (Responsive) */}
            <div className="flex-1 p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 min-h-0 overflow-y-auto lg:overflow-hidden">
                <MonitorList title="Shop Schedule" type="schedule" items={scheduleData} onItemClick={handleCardClick} />
                <MonitorList title="Registration Expired" type="danger" items={overdueData} onItemClick={handleCardClick} />
                <MonitorList title="Expiring Soon" type="warning" items={soonData} onItemClick={handleCardClick} />
                <MonitorList title="Service Required" type="info" items={serviceData} onItemClick={handleCardClick} />
            </div>

            {/* DETAIL MODAL */}
            {selectedUnitId && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={() => setSelectedUnitId(null)}>
                    <div className="bg-[#1a1a1a] border border-gray-700 rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
                        {(() => {
                            const vehicle = vehicles.find(v => v.unitId === selectedUnitId);
                            const unitOrders = orders.filter(o => o.unitId === selectedUnitId);

                            if (!vehicle) return <div className="p-8 text-center text-gray-400">Loading or Vehicle Not Found...</div>;

                            return (
                                <div className="flex flex-col max-h-[90vh]">
                                    {/* Header */}
                                    <div className="px-6 py-5 border-b border-gray-800 bg-gray-900/50 flex justify-between items-start">
                                        <div>
                                            <h2 className="text-3xl font-black text-white">{vehicle.unitId}</h2>
                                            <p className="text-gray-400 font-medium text-lg">{vehicle.description}</p>
                                            <div className="flex gap-3 mt-2">
                                                <span className="bg-gray-800 text-gray-300 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border border-gray-700">{vehicle.type}</span>
                                                <span className="bg-gray-800 text-gray-300 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border border-gray-700">{vehicle.year}</span>
                                                <span className="bg-gray-800 text-gray-300 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider border border-gray-700">{vehicle.vin || 'N/A'}</span>
                                            </div>
                                        </div>
                                        <button onClick={() => setSelectedUnitId(null)} className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 hover:text-white transition-colors">
                                            <X className="w-6 h-6" />
                                        </button>
                                    </div>

                                    {/* Content Scroll */}
                                    <div className="p-6 overflow-y-auto space-y-8">
                                        {/* Status Section */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="bg-[#252525] p-4 rounded-lg border border-gray-800">
                                                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <Calendar className="w-4 h-4" /> Registration
                                                </h3>
                                                <div className="space-y-2">
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-400">Expires:</span>
                                                        <span className={`font-bold ${new Date(vehicle.registrationExpiry || '') < new Date() ? 'text-red-500' : 'text-white'}`}>
                                                            {vehicle.registrationExpiry ? format(parseISO(vehicle.registrationExpiry), 'MMM d, yyyy') : 'N/A'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="bg-[#252525] p-4 rounded-lg border border-gray-800">
                                                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                    <Wrench className="w-4 h-4" /> Usage
                                                </h3>
                                                <div className="space-y-2">
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-400">Odometer:</span>
                                                        <span className="font-bold text-white text-lg">{vehicle.currentMiles.toLocaleString()} mi</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Active Work Orders */}
                                        <div>
                                            <h3 className="text-sm font-bold text-purple-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                                Active Shop Orders ({unitOrders.length})
                                            </h3>
                                            {unitOrders.length > 0 ? (
                                                <div className="space-y-3">
                                                    {unitOrders.map(order => (
                                                        <div key={order.id} className="bg-purple-900/20 border-l-4 border-purple-500 p-4 rounded flex justify-between items-center">
                                                            <div>
                                                                <div className="font-bold text-purple-100">{order.task}</div>
                                                                <div className="text-xs text-purple-300 mt-1">Assigned: {order.assignedTo || 'Unassigned'} • Due: {order.dueDate}</div>
                                                            </div>
                                                            <span className="bg-purple-900 text-purple-200 px-2 py-1 rounded text-xs font-bold uppercase">{order.status}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-gray-600 italic border border-dashed border-gray-800 p-4 rounded text-center">No active work orders.</div>
                                            )}
                                        </div>

                                        {/* Recent History */}
                                        <div>
                                            <h3 className="text-sm font-bold text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                                <FileText className="w-4 h-4" /> Recent Service History
                                            </h3>
                                            {selectedUnitHistory.length > 0 ? (
                                                <div className="space-y-3">
                                                    {selectedUnitHistory.map((h, i) => (
                                                        <div key={i} className="bg-[#252525] p-3 rounded border border-gray-800">
                                                            <div className="flex justify-between mb-1">
                                                                <span className="text-gray-300 font-bold text-sm">
                                                                    {h.serviceDate ? format(parseISO(h.serviceDate), 'MMM d, yyyy') : 'N/A'}
                                                                </span>
                                                                <span className="text-gray-500 text-xs font-mono">{h.reading} mi</span>
                                                            </div>
                                                            <p className="text-gray-400 text-sm">{h.notes}</p>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="text-gray-600 italic border border-dashed border-gray-800 p-4 rounded text-center">No recent history found.</div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            )}
        </div>
    );
}

function StatusBadge({ count, label, color }: { count: number, label: string, color: string }) {
    return (
        <div className={cn("px-4 py-2 rounded-lg flex flex-col items-center justify-center min-w-[100px]", color)}>
            <span className="text-2xl font-bold leading-none">{count}</span>
            <span className="text-[10px] uppercase font-bold opacity-80">{label}</span>
        </div>
    );
}
