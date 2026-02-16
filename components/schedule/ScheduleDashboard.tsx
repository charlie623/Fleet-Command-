"use client";

import { cn } from "@/lib/utils";
import { format, parseISO, addDays, isPast, isToday, isTomorrow } from "date-fns";
import { useState, useEffect, Suspense } from "react";
import { WorkOrder, Vehicle } from "@/types/vehicle";
import { getWorkOrders } from "@/lib/actions";
import { Prediction } from "@/lib/predictive-maintenance";
import {
    Calendar, CheckCircle, Plus, AlertTriangle,
    Wrench, ArrowRight, LayoutDashboard, List
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { KanbanBoard } from "./KanbanBoard";
import { TaskModal } from "./TaskModal";

interface ScheduleDashboardProps {
    predictions: Prediction[];
    vehicles: Vehicle[];
    initialOrders: WorkOrder[];
}

export function ScheduleDashboard(props: ScheduleDashboardProps) {
    return (
        <Suspense fallback={<div>Loading schedule...</div>}>
            <ScheduleContent {...props} />
        </Suspense>
    );
}

function ScheduleContent({ predictions, vehicles, initialOrders }: ScheduleDashboardProps) {
    const searchParams = useSearchParams();
    const [orders, setOrders] = useState<WorkOrder[]>(initialOrders);

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingOrder, setEditingOrder] = useState<WorkOrder | null>(null);

    // Initial Load & URL Params
    useEffect(() => {
        // We already have initial orders, but we can refresh if needed or just handle URL params
        const paramUnit = searchParams.get('unitId');
        const action = searchParams.get('action');

        if (paramUnit) {
            // Pre-fill for new task for SPECIFIC UNIT
            setEditingOrder({
                id: '',
                unitId: paramUnit,
                task: searchParams.get('task') || '',
                status: 'Pending',
                createdAt: new Date().toISOString()
            } as any);
            setIsModalOpen(true);
        } else if (action === 'new') {
            // Open EMPTY modal for new task (Quick Action)
            setEditingOrder(null);
            setIsModalOpen(true);
        }
    }, [searchParams]);

    const loadOrders = async () => {
        try {
            // Fetch all (including completed to show in Done column)
            const data = await getWorkOrders(true);
            setOrders(data);
        } catch (e) {
            console.error("Dashboard: Failed to load orders:", e);
        }
    };

    // Handlers
    const handleEdit = (order: WorkOrder) => {
        setEditingOrder(order);
        setIsModalOpen(true);
    };

    const handleCreate = () => {
        setEditingOrder(null);
        setIsModalOpen(true);
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setEditingOrder(null);
        loadOrders(); // Refresh after edit/create
    };

    // Filter Predictions (Low confidence or far future hidden)
    const suggestedTasks = predictions.filter(p =>
        p.type !== 'Trailer' &&
        p.confidence !== 'None' &&
        p.daysUntilDue < 30
    );

    return (
        <div className="pb-24 h-full flex flex-col">

            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        <LayoutDashboard className="w-8 h-8 text-blue-600" />
                        Shop Command Center
                    </h1>
                    <p className="text-gray-500 text-sm">Manage fleet maintenance and assignments</p>
                </div>
                <button
                    onClick={handleCreate}
                    className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/20 active:scale-95 transition-all"
                >
                    <Plus className="w-5 h-5" />
                    New Task
                </button>
            </div>

            {/* Suggestions Banner */}
            {suggestedTasks.length > 0 && (
                <div className="mb-8 overflow-x-auto pb-4">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase text-gray-400 mb-3 tracking-wider">
                        <AlertTriangle className="w-4 h-4" />
                        Suggested Maintenance ({suggestedTasks.length})
                    </div>
                    <div className="flex gap-4">
                        {suggestedTasks.map((p, i) => (
                            <div
                                key={i}
                                onClick={() => {
                                    setEditingOrder({
                                        id: '',
                                        unitId: p.unitId,
                                        task: `Service Due (${p.daysUntilDue} days)`,
                                        startDate: new Date().toISOString(), // Mock
                                        status: 'Pending',
                                        createdAt: new Date().toISOString()
                                    } as any);
                                    setIsModalOpen(true);
                                }}
                                className="min-w-[280px] bg-white p-4 rounded-xl border border-orange-100 shadow-sm hover:shadow-md cursor-pointer group transition-all"
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className="font-bold text-gray-900">{p.unitId}</span>
                                    <span className={`text-xs px-2 py-1 rounded font-bold ${p.daysUntilDue < 0 ? 'bg-red-100 text-red-700' : 'bg-orange-50 text-orange-600'}`}>
                                        {p.daysUntilDue < 0 ? 'Overdue' : `Due in ${p.daysUntilDue}d`}
                                    </span>
                                </div>
                                <div className="text-sm text-gray-600 group-hover:text-blue-600 transition-colors flex items-center gap-1">
                                    Create Work Order <ArrowRight className="w-4 h-4" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Kanban Board */}
            <div className="flex-1 min-h-0">
                <KanbanBoard orders={orders} onEdit={handleEdit} />
            </div>

            {/* Modal */}
            <TaskModal
                isOpen={isModalOpen}
                onClose={handleModalClose}
                editOrder={editingOrder}
                vehicles={vehicles}
            />
        </div>
    );
}

