import { Vehicle, VehicleStatus } from "@/types/vehicle";
import { calculateFleetStatus } from "@/lib/fleet-logic";
import { BadgeCheck, AlertTriangle, XCircle, Clock, ChevronRight, Edit, Download, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";

interface VehicleCardProps {
    vehicle: Vehicle;
    onEdit: (vehicle: Vehicle) => void;
    onHistory: (unitId: string) => void;
    onDelete: (row: number) => void;
}

export function VehicleCard({ vehicle, onEdit, onHistory, onDelete }: VehicleCardProps) {
    const { isOverdue, isDueSoon, needsService, serviceDetail } = calculateFleetStatus(vehicle);

    // Determine Card Style based on priority: Overdue > Due Soon > Needs Service
    let cardStyle = "border-gray-200";
    let badgeColor = "text-gray-400 bg-gray-100";
    let badgeIcon = null;

    if (isOverdue) {
        cardStyle = "border-red-300 bg-red-50/30";
        badgeColor = "bg-red-100/50 text-red-600";
        badgeIcon = <AlertTriangle className="w-4 h-4" />;
    } else if (isDueSoon) {
        cardStyle = "border-yellow-300 bg-yellow-50/30";
        badgeColor = "bg-yellow-100/50 text-yellow-600";
        badgeIcon = <Clock className="w-4 h-4" />;
    } else if (needsService) {
        cardStyle = "border-blue-300 bg-blue-50/20";
        badgeColor = "bg-blue-100/50 text-blue-600";
        badgeIcon = <Clock className="w-4 h-4" />;
    }

    return (
        <div className={cn(
            "bg-white rounded-lg shadow-sm border p-4 mb-4 relative overflow-hidden transition-all",
            cardStyle
        )}>
            {(needsService || isOverdue || isDueSoon) && (
                <div className={cn("absolute top-0 right-0 p-1 rounded-bl-lg", badgeColor)}>
                    {badgeIcon}
                </div>
            )}

            <div className="flex justify-between items-start mb-3">
                <div>
                    <h3 className="text-lg font-bold text-gray-900">{vehicle.unitId}</h3>
                    <p className="text-sm text-gray-500 font-medium">{vehicle.description}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                    {isOverdue && <span className="bg-red-100 text-red-700 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide border border-red-200">Expired</span>}
                    {isDueSoon && <span className="bg-yellow-100 text-yellow-800 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide border border-yellow-200">Expiring Soon</span>}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm mb-4">
                <div>
                    <span className="text-gray-400 text-xs block uppercase tracking-wider">Plate / VIN</span>
                    <span className="font-mono text-gray-700">{vehicle.plate || '-'}</span>
                    {vehicle.vin && <span className="block text-xs text-gray-400 font-mono truncate">{vehicle.vin.slice(-6)}</span>}
                </div>
                <div>
                    <span className="text-gray-400 text-xs block uppercase tracking-wider">Registration</span>
                    {vehicle.registrationExpiry
                        ? format(parseISO(vehicle.registrationExpiry), 'MM/dd/yy')
                        : '-'
                    }
                </div>
                <div className="col-span-2">
                    <span className="text-gray-400 text-xs block uppercase tracking-wider">Service Status</span>
                    <div className={cn("font-medium", needsService ? "text-blue-700" : "text-gray-600")}>
                        {serviceDetail?.split(" since")[0] || '-'}
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-2">
                <div className="font-mono font-bold text-gray-700 text-lg">
                    {vehicle.type === 'Skid Loader'
                        ? `${vehicle.currentHours.toLocaleString()} hrs`
                        : `${vehicle.currentMiles.toLocaleString()} mi`
                    }
                </div>

                <div className="flex items-center gap-1">
                    <button
                        onClick={() => onEdit(vehicle)}
                        className="p-2 border border-gray-200 rounded-lg hover:bg-yellow-50 hover:text-yellow-600 text-gray-500 transition-colors"
                    >
                        <Edit className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => onHistory(vehicle.unitId)}
                        className="p-2 border border-gray-200 rounded-lg hover:bg-blue-50 hover:text-blue-600 text-gray-500 transition-colors"
                    >
                        <Download className="w-4 h-4" />
                    </button>
                    <button
                        onClick={() => vehicle.row && onDelete(vehicle.row)}
                        className="p-2 border border-gray-200 rounded-lg hover:bg-red-50 hover:text-red-600 text-gray-500 transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}
