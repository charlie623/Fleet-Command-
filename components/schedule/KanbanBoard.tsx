"use client";

import { useMemo, useState, useEffect } from "react";
import { WorkOrder } from "@/types/vehicle";
import { DndContext, DragOverlay, closestCorners, KeyboardSensor, PointerSensor, useSensor, useSensors, DragStartEvent, DragOverEvent, DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { format } from "date-fns";
import { Calendar, User, AlignLeft, AlertCircle, CheckCircle, Clock } from "lucide-react";
import { updateWorkOrder } from "@/lib/actions";

interface KanbanBoardProps {
    orders: WorkOrder[];
    onEdit: (order: WorkOrder) => void;
}

const COLUMNS = [
    { id: 'Pending', title: 'To Do', color: 'bg-gray-100 border-gray-200' },
    { id: 'In Progress', title: 'In Progress', color: 'bg-blue-50 border-blue-200' },
    { id: 'Waiting', title: 'Waiting', color: 'bg-yellow-50 border-yellow-200' },
    { id: 'Completed', title: 'Done', color: 'bg-green-50 border-green-200' }
];

export function KanbanBoard({ orders: initialOrders, onEdit }: KanbanBoardProps) {
    const [orders, setOrders] = useState(initialOrders);
    const [activeId, setActiveId] = useState<string | null>(null);

    // Sync prop changes to local state
    useEffect(() => {
        setOrders(initialOrders);
    }, [initialOrders]);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 8,
            },
        }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
    );

    // Group orders by status
    const columns = useMemo(() => {
        const groups: Record<string, WorkOrder[]> = {
            'Pending': [],
            'In Progress': [],
            'Waiting': [],
            'Completed': []
        };
        orders.forEach(o => {
            // Normalize status to title case if needed, or fallback to Pending
            // This handles "pending" (lowercase) or missing status
            let status = o.status;
            if (!groups[status]) {
                console.warn("Invalid status found:", status, "for order:", o.id, "Defaulting to Pending");
                status = 'Pending';
            }
            groups[status].push(o);
        });
        return groups;
    }, [orders]);

    const handleDragStart = (event: DragStartEvent) => {
        setActiveId(event.active.id as string);
    };

    const handleDragOver = (event: DragOverEvent) => {
        const { active, over } = event;
        if (!over) return;
        // Simple visual drag over logic if needed, usually handled by SortableContext
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;
        setActiveId(null);

        if (!over) return;

        const activeId = active.id as string;
        const overId = over.id as string;

        // Find source and dest containers
        const activeOrder = orders.find(o => o.id === activeId);
        if (!activeOrder) return;

        // Determine new Status
        let newStatus = activeOrder.status;

        // If over a container directly (empty column)
        if (COLUMNS.some(c => c.id === overId)) {
            newStatus = overId as any;
        } else {
            // Over another item
            const overOrder = orders.find(o => o.id === overId);
            if (overOrder) {
                newStatus = overOrder.status;
            }
        }

        if (activeOrder.status !== newStatus) {
            // Optimistic Update
            setOrders(prev => prev.map(o =>
                o.id === activeId ? { ...o, status: newStatus } : o
            ));

            // Server Action
            await updateWorkOrder({ ...activeOrder, status: newStatus });
        }
    };

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="flex flex-col md:grid md:grid-cols-4 gap-6 h-full min-h-[500px] pb-4">
                {/* Mobile: Horizontal Tabs/Scroll or Stacked? Stacked is better for Drag Drop on mobile usually, 
                    but if user wants "optimized", horizontal scroll snap is better for space.
                    Let's stick to vertical stack for now as DnD is tricky with horizontal scroll on mobile without proper handles.
                    Actually, let's keep vertical stack but ensure it doesn't overflow weirdly. 
                    Reverting to Grid 1 but ensuring heights.
                */}

                {/* 
                   Correction: User wants 'optimized'. Vertical stacking 4 columns makes the page HUGE.
                   Let's use a subtle horizontal scroll for mobile.
                 */}
                <div className="md:hidden flex overflow-x-auto gap-4 snap-x snap-mandatory pb-4 px-1">
                    {COLUMNS.map(col => (
                        <div key={col.id} className={`flex-shrink-0 w-[85vw] flex flex-col h-full rounded-2xl border-2 ${col.color} p-4 snap-center`}>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-gray-700 uppercase tracking-wider text-sm">{col.title}</h3>
                                <span className="bg-white/50 px-2 py-1 rounded text-xs font-bold text-gray-500">
                                    {columns[col.id].length}
                                </span>
                            </div>
                            <div className="flex-1 space-y-3 overflow-y-auto">
                                <SortableContext items={columns[col.id].map(o => o.id)} strategy={verticalListSortingStrategy}>
                                    {columns[col.id].map(order => (
                                        <KanbanCard key={order.id} order={order} onClick={() => onEdit(order)} />
                                    ))}
                                </SortableContext>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Desktop: Grid */}
                <div className="hidden md:grid grid-cols-4 gap-6 h-full">
                    {COLUMNS.map(col => (
                        <div key={col.id} className={`flex flex-col h-full rounded-2xl border-2 ${col.color} p-4 min-w-[280px]`}>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-gray-700 uppercase tracking-wider text-sm">{col.title}</h3>
                                <span className="bg-white/50 px-2 py-1 rounded text-xs font-bold text-gray-500">
                                    {columns[col.id].length}
                                </span>
                            </div>

                            <div className="flex-1 space-y-3">
                                <SortableContext items={columns[col.id].map(o => o.id)} strategy={verticalListSortingStrategy}>
                                    {columns[col.id].map(order => (
                                        <KanbanCard
                                            key={order.id}
                                            order={order}
                                            onClick={() => onEdit(order)}
                                            onQuickStatus={async (e) => {
                                                e.stopPropagation();
                                                const nextStatus = {
                                                    'Pending': 'In Progress',
                                                    'Waiting': 'In Progress',
                                                    'In Progress': 'Completed',
                                                    'Completed': null
                                                }[order.status] as any;

                                                if (nextStatus) {
                                                    // Optimistic
                                                    setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: nextStatus } : o));
                                                    await updateWorkOrder({ ...order, status: nextStatus });
                                                }
                                            }}
                                        />
                                    ))}
                                </SortableContext>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <DragOverlay>
                {activeId ? (
                    <KanbanCard order={orders.find(o => o.id === activeId)!} isOverlay />
                ) : null}
            </DragOverlay>
        </DndContext>
    );
}

function KanbanCard({ order, onClick, onQuickStatus, isOverlay }: { order: WorkOrder, onClick?: () => void, onQuickStatus?: (e: any) => void, isOverlay?: boolean }) {
    const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: order.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    // Quick Action Config
    const quickAction = {
        'Pending': { icon: Clock, label: 'Start', color: 'text-blue-600 bg-blue-50 hover:bg-blue-100' },
        'Waiting': { icon: Clock, label: 'Resume', color: 'text-orange-600 bg-orange-50 hover:bg-orange-100' },
        'In Progress': { icon: CheckCircle, label: 'Done', color: 'text-green-600 bg-green-50 hover:bg-green-100' },
        'Completed': null
    }[order.status];

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            onClick={onClick}
            className={`
                bg-white p-4 rounded-xl shadow-sm border border-gray-200 group cursor-grab active:cursor-grabbing hover:shadow-md transition-all
                ${isOverlay ? 'shadow-2xl rotate-2 ring-2 ring-blue-500' : ''}
            `}
        >
            <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-lg text-gray-900">{order.unitId}</span>
                {order.dueDate && (
                    <div className={`flex items-center text-xs font-bold px-2 py-1 rounded ${new Date(order.dueDate) < new Date() ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'
                        }`}>
                        <Calendar className="w-3 h-3 mr-1" />
                        {format(new Date(order.dueDate), 'MMM d')}
                    </div>
                )}
            </div>

            <p className="text-gray-700 text-sm font-medium line-clamp-2 mb-3">{order.task}</p>

            <div className="flex items-center justify-between pt-3 border-t border-gray-50 mt-2">
                <div className="flex items-center gap-2">
                    {order.assignedTo ? (
                        <div className="flex items-center text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded-full font-bold">
                            <User className="w-3 h-3 mr-1" />
                            {order.assignedTo}
                        </div>
                    ) : (
                        <div className="text-xs text-gray-400 italic flex items-center">
                            <User className="w-3 h-3 mr-1" /> Unassigned
                        </div>
                    )}
                </div>

                {/* Mechanic Notes Icon */}
                <div className="flex items-center gap-2">
                    {order.mechanicNotes && (
                        <div className="text-gray-400">
                            <AlignLeft className="w-4 h-4" />
                        </div>
                    )}

                    {/* Quick Action Button */}
                    {quickAction && !isOverlay && (
                        <button
                            onPointerDown={e => e.stopPropagation()} // Prevent drag
                            onClick={onQuickStatus}
                            className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold transition-colors ${quickAction.color}`}
                        >
                            <quickAction.icon className="w-3 h-3" />
                            {quickAction.label}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
