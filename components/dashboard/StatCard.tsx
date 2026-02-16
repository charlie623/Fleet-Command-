import { cn } from "@/lib/utils";

interface StatCardProps {
    label: string;
    value: number | string;
    type?: 'total' | 'danger' | 'warning' | 'info';
    active?: boolean;
    onClick?: () => void;
}

export function StatCard({ label, value, type = 'total', active, onClick }: StatCardProps) {

    const variantStyles = {
        total: {
            border: "border-emerald-500 dark:border-emerald-500",
            bg: "hover:bg-emerald-50 dark:hover:bg-emerald-900/20",
            active: "bg-emerald-100 dark:bg-emerald-900/40 ring-emerald-500",
            text: "text-emerald-700 dark:text-emerald-400"
        },
        danger: {
            border: "border-red-500 dark:border-red-500",
            bg: "hover:bg-red-50 dark:hover:bg-red-900/20",
            active: "bg-red-100 dark:bg-red-900/40 ring-red-500",
            text: "text-red-700 dark:text-red-400"
        },
        warning: {
            border: "border-amber-500 dark:border-amber-500",
            bg: "hover:bg-amber-50 dark:hover:bg-amber-900/20",
            active: "bg-amber-100 dark:bg-amber-900/40 ring-amber-500",
            text: "text-amber-700 dark:text-amber-400"
        },
        info: {
            border: "border-blue-500 dark:border-blue-500",
            bg: "hover:bg-blue-50 dark:hover:bg-blue-900/20",
            active: "bg-blue-100 dark:bg-blue-900/40 ring-blue-500",
            text: "text-blue-700 dark:text-blue-400"
        },
    };

    const styles = variantStyles[type];

    return (
        <div
            onClick={onClick}
            className={cn(
                "cursor-pointer bg-white dark:bg-slate-900 p-6 rounded-lg shadow-sm border-b-4 transition-all duration-200 select-none",
                "hover:-translate-y-0.5 hover:shadow-md active:translate-y-0",
                styles.border,
                styles.bg,
                active && `ring-2 ring-inset ${styles.active}`
            )}
        >
            <div className="text-4xl font-bold text-gray-900 dark:text-white mb-1">{value}</div>
            <div className={cn("text-xs font-bold uppercase tracking-widest", styles.text)}>{label}</div>
        </div>
    );
}
