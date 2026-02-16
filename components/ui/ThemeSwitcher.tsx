"use client"

import * as React from "react"
import { Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

export function ThemeSwitcher({ className }: { className?: string }) {
    const { theme, setTheme } = useTheme()
    const [mounted, setMounted] = React.useState(false)

    // Avoid hydration mismatch
    React.useEffect(() => {
        setMounted(true)
    }, [])

    if (!mounted) {
        return <div className={cn("w-full h-9 bg-muted/20 animate-pulse rounded-full", className)} />
    }

    const isDark = theme === 'dark'

    return (
        <div className={cn("flex items-center gap-2 bg-muted/50 p-1 rounded-full border border-border w-full max-w-[200px]", className)}>
            <button
                onClick={() => setTheme("light")}
                className={cn(
                    "flex-1 flex items-center justify-center gap-2 text-sm font-medium py-1.5 px-3 rounded-full transition-all duration-200",
                    !isDark
                        ? "bg-white text-gray-900 shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
            >
                <Sun className="w-4 h-4" />
                <span className="hidden sm:inline">Light</span>
            </button>
            <button
                onClick={() => setTheme("dark")}
                className={cn(
                    "flex-1 flex items-center justify-center gap-2 text-sm font-medium py-1.5 px-3 rounded-full transition-all duration-200",
                    isDark
                        ? "bg-slate-800 text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
            >
                <Moon className="w-4 h-4" />
                <span className="hidden sm:inline">Dark</span>
            </button>
        </div>
    )
}
