import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Crosshair, Calendar, MonitorPlay, Settings, LogOut, Link2, Map, ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

const NAV_ITEMS = [
    { label: "Fleet Overview", href: "/dashboard", icon: LayoutGrid },
    { label: "Dispatch", href: "/dashboard/dispatch", icon: Map },
    { label: "Schedule", href: "/dashboard/schedule", icon: Calendar },
    { label: "Service Logs", href: "/dashboard/service", icon: ScrollText },
    { label: "The Hitch", href: "/dashboard/towing", icon: Link2 },
    { label: "War Room", href: "/dashboard/analytics", icon: Crosshair },
    { label: "Monitor Mode", href: "/monitor", icon: MonitorPlay },
];


interface SidebarProps {
    className?: string;
    onClose?: () => void;
}

export function Sidebar({ className, onClose }: SidebarProps) {
    const pathname = usePathname();

    return (
        <aside className={cn("fixed left-0 top-0 z-40 h-screen w-72 border-r border-green-800 bg-[#2E5936] text-white transition-transform shadow-xl flex flex-col", className)}>
            {/* High Contrast Brand Header */}
            <div className="h-48 bg-white flex flex-col items-center justify-center border-b-4 border-green-500 shrink-0">
                <img
                    src="/Logo.png"
                    alt="Rusty Oak Logo"
                    className="h-28 w-auto object-contain mb-2"
                />
                <span className="text-sm font-bold text-gray-400 tracking-widest uppercase mt-2">
                    Fleet Command
                </span>
            </div>

            <div className="flex flex-col justify-between h-[calc(100vh-4rem)] p-4">
                <nav className="space-y-1">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                                    (item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href))
                                        ? "bg-[#74bc1f] text-white shadow-sm"
                                        : "text-green-100 hover:bg-green-800/50 hover:text-white hover:translate-x-1"
                                )}
                            >
                                <Icon className={cn("h-5 w-5", (item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href)) ? "text-white" : "text-green-300")} />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>



                <div className="my-4 border-t border-gray-200 dark:border-gray-800 mx-4"></div>

                <div className="border-t border-green-800/20 dark:border-slate-800 pt-4 space-y-1">
                    <div className="px-3 pb-2">
                        <ThemeSwitcher className="w-full" />
                    </div>
                    <Link href="/dashboard/settings" className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-green-100 transition-colors hover:bg-green-800/50 hover:text-white hover:translate-x-1">
                        <Settings className="h-5 w-5 text-green-300" />
                        Settings
                    </Link>
                    <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-green-100 transition-colors hover:bg-green-800/50 hover:text-white hover:translate-x-1">
                        <LogOut className="h-5 w-5 text-green-300" />
                        Sign Out
                    </button>
                </div>
            </div>

            {/* Mobile Overlay Backdrop - Hidden on Desktop */}
            {
                onClose && (
                    <div
                        className="md:hidden absolute inset-0 z-[-1] bg-black/50"
                        onClick={onClose}
                    />
                )
            }
        </aside >
    );
}
