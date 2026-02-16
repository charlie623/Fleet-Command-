"use client";

import { Sidebar } from "@/components/dashboard/Sidebar";
import { MobileHeader } from "@/components/dashboard/MobileHeader";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="min-h-screen bg-gray-50/30 dark:bg-slate-950">
            {/* Desktop Sidebar (Hidden on Mobile) */}
            <Sidebar className="hidden md:flex" />

            {/* Mobile Sidebar (Toggled) */}
            <div className={cn(
                "fixed inset-0 z-50 md:hidden transition-opacity duration-300",
                isSidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
            )}>
                {/* Backdrop */}
                <div
                    className="absolute inset-0 bg-black/50"
                    onClick={() => setIsSidebarOpen(false)}
                />
                {/* Sidebar Slide-in */}
                <div className={cn(
                    "absolute left-0 top-0 h-full w-72 transition-transform duration-300 transform",
                    isSidebarOpen ? "translate-x-0" : "-translate-x-full"
                )}>
                    <Sidebar onClose={() => setIsSidebarOpen(false)} />
                </div>
            </div>

            <main className="md:ml-72 min-h-screen transition-all duration-300">
                <MobileHeader onMenuClick={() => setIsSidebarOpen(true)} />
                {children}
            </main>
        </div>
    );
}
