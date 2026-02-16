"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { WorkOrder } from '@/types/vehicle';

export default function ShopStatusBarChart({ orders }: { orders: WorkOrder[] }) {
    const data = [
        {
            name: 'Pending',
            value: orders.filter(o => o.status === 'Pending').length,
            color: '#9ca3af',
            units: orders.filter(o => o.status === 'Pending').map(o => o.unitId).join(', ')
        },
        {
            name: 'Active',
            value: orders.filter(o => o.status === 'In Progress').length,
            color: '#a855f7',
            units: orders.filter(o => o.status === 'In Progress').map(o => o.unitId).join(', ')
        },
        {
            name: 'Waiting',
            value: orders.filter(o => o.status === 'Waiting').length,
            color: '#eab308',
            units: orders.filter(o => o.status === 'Waiting').map(o => o.unitId).join(', ')
        },
    ];

    const CustomTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div className="bg-gray-800 border border-gray-700 p-3 rounded-lg shadow-xl">
                    <p className="font-bold text-white mb-1">{label}: {data.value}</p>
                    {data.value > 0 && (
                        <div className="text-xs text-gray-300 max-w-[200px] break-words">
                            {data.units}
                        </div>
                    )}
                </div>
            );
        }
        return null;
    };

    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 30, left: 30, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" stroke="#9ca3af" fontSize={10} width={50} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
}
