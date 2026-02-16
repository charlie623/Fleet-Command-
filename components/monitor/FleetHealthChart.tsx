"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Vehicle } from '@/types/vehicle';

export default function FleetHealthChart({ vehicles }: { vehicles: Vehicle[] }) {
    const data = [
        { name: 'Active', value: vehicles.filter(v => v.status === 'Active').length, color: '#22c55e' }, // Green
        { name: 'Inactive', value: vehicles.filter(v => v.status === 'Inactive' || v.status === 'Wrecked').length, color: '#ef4444' }, // Red
        { name: 'Sold', value: vehicles.filter(v => v.status === 'Sold').length, color: '#3b82f6' }, // Blue
    ];

    return (
        <ResponsiveContainer width="100%" height="100%">
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius="60%"
                    outerRadius="80%"
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                    contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', fontSize: '12px' }}
                    itemStyle={{ color: '#fff' }}
                />
            </PieChart>
        </ResponsiveContainer>
    );
}
