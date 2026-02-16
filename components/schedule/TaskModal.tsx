"use client";

import { useState, useEffect } from "react";
import { format } from "date-fns";
import { X, User, AlignLeft, Calendar, FileText, Trash2, ChevronDown } from "lucide-react";
import { Vehicle, WorkOrder } from "@/types/vehicle";
import { createWorkOrder, updateWorkOrder, deleteWorkOrder } from "@/lib/actions";

interface TaskModalProps {
    isOpen: boolean;
    onClose: () => void;
    editOrder?: WorkOrder | null;
    defaultStatus?: 'Pending' | 'In Progress' | 'Waiting' | 'Completed';
    vehicles?: Vehicle[];
}

export function TaskModal({ isOpen, onClose, editOrder, defaultStatus = 'Pending', vehicles = [] }: TaskModalProps) {
    // Form State
    const [unitId, setUnitId] = useState("");
    const [task, setTask] = useState("");
    const [dueDate, setDueDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [assignedTo, setAssignedTo] = useState("");
    const [mechanicNotes, setMechanicNotes] = useState("");
    const [status, setStatus] = useState(defaultStatus);

    useEffect(() => {
        if (editOrder) {
            setUnitId(editOrder.unitId);
            setTask(editOrder.task);
            setDueDate(editOrder.dueDate || format(new Date(), 'yyyy-MM-dd'));
            setAssignedTo(editOrder.assignedTo || "");
            setMechanicNotes(editOrder.mechanicNotes || "");
            setStatus(editOrder.status);
        } else {
            // Reset for new
            setUnitId("");
            setTask("");
            setDueDate(format(new Date(), 'yyyy-MM-dd'));
            setAssignedTo("");
            setMechanicNotes("");
            setStatus(defaultStatus);
        }
    }, [editOrder, isOpen, defaultStatus]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log("Submitting task form...", { unitId, task, status });

        try {
            if (editOrder) {
                // Update
                console.log("Updating existing order...");
                await updateWorkOrder({
                    ...editOrder,
                    unitId,
                    task,
                    dueDate,
                    assignedTo,
                    mechanicNotes,
                    status: status as any
                });
            } else {
                // Create
                console.log("Creating new order...");
                await createWorkOrder(unitId, task, dueDate, assignedTo, mechanicNotes);
            }
            console.log("Task saved successfully.");
            onClose();
        } catch (error: any) {
            console.error("Task save failed:", error);
            alert("Failed to save task. Please try again.\n\nError: " + (error.message || "Unknown error"));
        }
    };

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
            <div
                className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-5 border-b border-gray-100 bg-gray-50/50">
                    <h2 className="text-xl font-bold text-gray-900">
                        {editOrder ? `Edit Task: ${editOrder.unitId}` : "New Task"}
                    </h2>
                    <button onClick={onClose} className="p-2 -mr-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">

                    {/* Top Row: Unit ID & Date */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Unit ID</label>
                            {/* Mobile Friendly Datalist (Select or Type) */}
                            <div className="relative">
                                <input
                                    list="vehicles-list"
                                    className="w-full text-lg p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all font-bold uppercase placeholder:text-gray-400 pr-10"
                                    placeholder="SELECT OR TYPE UNIT"
                                    value={unitId}
                                    onChange={e => setUnitId(e.target.value)}
                                    required={!unitId}
                                />
                                <datalist id="vehicles-list">
                                    {vehicles.map(v => (
                                        <option key={v.unitId} value={v.unitId}>{v.description}</option>
                                    ))}
                                </datalist>
                                {unitId ? (
                                    <button
                                        type="button"
                                        onClick={() => setUnitId('')}
                                        className="absolute right-3 top-3.5 text-gray-400 hover:text-gray-600 p-1"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                ) : (
                                    <div className="absolute right-3 top-4 pointer-events-none text-gray-400">
                                        <ChevronDown className="w-5 h-5 opacity-50" />
                                    </div>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Due Date</label>
                            <div className="relative">
                                <Calendar className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                                <input
                                    type="date"
                                    className="w-full text-lg p-3 pl-10 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                                    value={dueDate}
                                    onChange={e => setDueDate(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Task Description & Quick Chips */}
                    <div>
                        <div className="flex justify-between items-end mb-1.5">
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                Description
                            </label>
                            {task && (
                                <button
                                    type="button"
                                    onClick={() => setTask('')}
                                    className="text-xs font-bold text-gray-400 hover:text-red-500 transition-colors uppercase"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                        <textarea
                            rows={2}
                            className="w-full text-lg p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all resize-none placeholder:text-gray-300 mb-2"
                            placeholder="What needs to be done?"
                            value={task}
                            onChange={e => setTask(e.target.value)}
                            required
                        />
                        {/* Quick Chips */}
                        <div className="flex flex-wrap gap-2">
                            {["Oil Change", "Brakes", "Tires", "Inspection", "Lights", "Grease", "Hydraulics"].map(t => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => setTask(prev => {
                                        if (prev.includes(t)) return prev; // Avoid duplicates
                                        return prev ? `${prev}, ${t}` : t;
                                    })}
                                    className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-sm font-semibold transition-colors active:bg-blue-100 active:text-blue-600"
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Assignment */}
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 flex items-center gap-1">
                            <User className="w-3 h-3" />
                            Assigned Mechanic
                        </label>
                        <input
                            className="w-full p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
                            placeholder="Unassigned"
                            value={assignedTo}
                            onChange={e => setAssignedTo(e.target.value)}
                        />
                    </div>

                    {/* Mechanic Notes */}
                    <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5 flex items-center gap-1 text-blue-600">
                            <AlignLeft className="w-3 h-3" />
                            Mechanic Notes
                        </label>
                        <textarea
                            rows={3}
                            className="w-full p-3 bg-blue-50/50 border border-blue-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all resize-none placeholder:text-blue-300 text-blue-900"
                            placeholder="Notes, parts needed, observations..."
                            value={mechanicNotes}
                            onChange={e => setMechanicNotes(e.target.value)}
                        />
                    </div>

                    {/* Actions */}
                    <div className="pt-2 flex gap-3">
                        {editOrder && (
                            <div className="flex-1">
                                <select
                                    value={status}
                                    onChange={e => setStatus(e.target.value as any)}
                                    className="w-full h-full p-3 bg-gray-100 border border-gray-200 rounded-xl font-bold text-gray-600"
                                >
                                    <option value="Pending">Pending</option>
                                    <option value="In Progress">In Progress</option>
                                    <option value="Waiting">Waiting</option>
                                    <option value="Completed">Completed</option>
                                </select>
                            </div>
                        )}
                        {editOrder && (
                            <button
                                type="button"
                                onClick={async () => {
                                    if (confirm("Are you sure you want to delete this task?")) {
                                        try {
                                            if (editOrder.row) {
                                                await deleteWorkOrder(editOrder.row);
                                                onClose();
                                            }
                                        } catch (e) {
                                            alert("Failed to delete.");
                                        }
                                    }
                                }}
                                className="mr-auto p-4 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors"
                                title="Delete Task"
                            >
                                <Trash2 className="w-6 h-6" />
                            </button>
                        )}
                        <button
                            type="submit"
                            className="flex-[2] py-4 bg-blue-600 text-white font-bold text-lg rounded-xl hover:bg-blue-700 active:scale-[0.98] transition-all shadow-lg shadow-blue-600/20"
                        >
                            {editOrder ? 'Save Changes' : 'Create Task'}
                        </button>
                    </div>

                </form>
            </div>
        </div>
    );
}
