"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { Vehicle } from "@/types/vehicle";
import { calculateFleetStatus } from "@/lib/fleet-logic";

interface FleetHealthPieChartProps {
    vehicles: Vehicle[];
}

export function FleetHealthPieChart({ vehicles }: FleetHealthPieChartProps) {
    const stats = vehicles.map(v => calculateFleetStatus(v));

    const needsService = stats.filter(s => s.needsService).length;
    const expired = stats.filter(s => s.isOverdue).length;
    const warning = stats.filter(s => s.isDueSoon).length;
    const healthy = vehicles.length - (needsService + expired + warning);

    // If a vehicle is BOTH expired and needs service, it might be double counted in logic above if not careful
    // But for a simple pie chart, let's prioritize the "worst" status
    // Or simpler:
    // Status Hierarchy: Expired > Service Due > Warning > Healthy

    let countExpired = 0;
    let countService = 0;
    let countWarning = 0;
    let countHealthy = 0;

    stats.forEach(s => {
        if (s.isOverdue) countExpired++;
        else if (s.needsService) countService++;
        else if (s.isDueSoon) countWarning++;
        else countHealthy++;
    });

    const data = [
        { name: 'Healthy', value: countHealthy, color: '#10B981' }, // emerald-500
        { name: 'Service Due', value: countService, color: '#3B82F6' }, // blue-500
        { name: 'Expiring Soon', value: countWarning, color: '#F59E0B' }, // amber-500
        { name: 'Overdue', value: countExpired, color: '#EF4444' }, // red-500
    ].filter(d => d.value > 0);

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100 flex flex-col items-center justify-center h-full min-h-[300px]">
            <h3 className="text-gray-700 font-bold mb-4 text-center">Fleet Health Distribution</h3>
            <div className="w-full h-[250px] text-xs">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={data}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                        >
                            {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            itemStyle={{ fontWeight: 'bold' }}
                        />
                        <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
