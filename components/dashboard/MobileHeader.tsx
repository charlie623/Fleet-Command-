
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface MobileHeaderProps {
    onMenuClick: () => void;
}

export function MobileHeader({ onMenuClick }: MobileHeaderProps) {
    return (
        <header className="md:hidden flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800 sticky top-0 z-30">
            <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" onClick={onMenuClick}>
                    <Menu className="h-6 w-6 text-gray-700 dark:text-gray-200" />
                </Button>
                <span className="font-bold text-lg text-gray-900 dark:text-white">Fleet Command</span>
            </div>
        </header>
    );
}
