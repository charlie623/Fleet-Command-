"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface MonitorItem {
    id: string; // unitId
    title: string;
    detail: string;
}

interface MonitorListProps {
    title: string;
    type: 'danger' | 'warning' | 'info' | 'schedule';
    items: MonitorItem[];
    intervalSeconds?: number;
    onItemClick?: (id: string) => void;
}

const ITEMS_PER_PAGE = 6;

export function MonitorList({ title, type, items, intervalSeconds = 10, onItemClick }: MonitorListProps) {
    const [page, setPage] = useState(0);

    const totalPages = Math.ceil(items.length / ITEMS_PER_PAGE);

    useEffect(() => {
        if (totalPages <= 1) return;

        const interval = setInterval(() => {
            setPage(prev => (prev + 1) >= totalPages ? 0 : prev + 1);
        }, intervalSeconds * 1000);

        return () => clearInterval(interval);
    }, [totalPages, intervalSeconds]);

    // Reset page if items change drastically
    useEffect(() => {
        setPage(0);
    }, [items.length]);

    const displayItems = items.slice(page * ITEMS_PER_PAGE, (page + 1) * ITEMS_PER_PAGE);

    const colors = {
        danger: "border-danger text-danger",
        warning: "border-warning text-warning",
        info: "border-info text-info",
        schedule: "border-purple-500 text-purple-400",
    };

    const headerColors = {
        danger: "text-red-400",
        warning: "text-amber-400",
        info: "text-blue-400",
        schedule: "text-purple-400",
    };

    const borderColors = {
        danger: "border-l-red-500",
        warning: "border-l-amber-500",
        info: "border-l-blue-500",
        schedule: "border-l-purple-500",
    };

    return (
        <div className={cn("bg-monitor-surface border border-gray-800 rounded-lg p-4 flex flex-col h-full", colors[type].split(" ")[0])}>
            <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
                <h2 className={cn("text-xl font-bold uppercase tracking-wider", headerColors[type])}>{title}</h2>
                {totalPages > 1 && (
                    <span className="text-gray-500 text-sm font-mono font-bold">
                        {page + 1}/{totalPages}
                    </span>
                )}
            </div>

            <div className="flex-1 overflow-hidden space-y-3">
                {items.length === 0 ? (
                    <div className="text-gray-600 italic text-center mt-10">No items</div>
                ) : (
                    displayItems.map((item) => (
                        <div
                            key={item.id}
                            onClick={() => onItemClick?.(item.id)}
                            className={cn(
                                "bg-[#252525] p-4 rounded border-l-4 animate-in fade-in slide-in-from-bottom-2 duration-500 cursor-pointer hover:bg-[#333] transition-colors active:scale-[0.98]",
                                borderColors[type]
                            )}
                        >
                            <div className="text-lg font-bold text-gray-100 mb-1">{item.title}</div>
                            <div className="text-sm text-gray-400">{item.detail}</div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
