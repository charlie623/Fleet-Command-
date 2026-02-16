"use client";

import Link from "next/link";

import { ServiceHistory, Vehicle, WorkOrder } from "@/types/vehicle";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, LineChart, Line, Legend } from 'recharts';
import { useMemo } from "react";
import { Activity, Calendar, Wrench, AlertTriangle, Gauge, Crosshair, CheckCircle, Clock, Plus, List } from "lucide-react";
import { calculatePredictions } from "@/lib/predictive-maintenance";
import FleetHealthChart from "../monitor/FleetHealthChart";
import ShopStatusBarChart from "../monitor/ShopStatusBarChart";
import { format, parseISO } from "date-fns";

interface AnalyticsDashboardProps {
    vehicles: Vehicle[];
    history: ServiceHistory[];
    orders: WorkOrder[];
}

export function AnalyticsDashboard({ vehicles, history, orders }: AnalyticsDashboardProps) {
    const activeVehicles = vehicles.filter(v => v.status !== 'Sold' && v.status !== 'Wrecked');

    // Leverage the Predictive Engine to get usage stats
    const vehicleStats = useMemo(() => calculatePredictions(vehicles, history), [vehicles, history]);

    // 1. "Hardest Working" Leaderboard (Usage Rate)
    const usageLeaderboard = useMemo(() => {
        return vehicleStats
            .filter(v => v.type === 'Truck' || v.type === 'Car') // Only road vehicles for now
            .sort((a, b) => b.dailyUsageRate - a.dailyUsageRate)
            .slice(0, 5)
            .map(v => ({
                unitId: v.unitId,
                rate: v.dailyUsageRate
            }));
    }, [vehicleStats]);

    // 2. Fleet Age Profile (Stacked by Type)
    const ageProfile = useMemo(() => {
        const data: Record<string, any> = {};

        activeVehicles.forEach(v => {
            const year = v.year.toString();
            // Initialize if new year
            if (!data[year]) {
                data[year] = {
                    year,
                    Truck: 0, TruckUnits: [],
                    Trailer: 0, TrailerUnits: [],
                    Car: 0, CarUnits: [],
                    'Skid Loader': 0, 'Skid LoaderUnits': [],
                    UTV: 0, UTVUnits: []
                };
            }

            // Increment type count safely & add unit ID
            const type = v.type as string; // 'Truck', 'Trailer', etc.
            if (data[year][type] !== undefined) {
                data[year][type]++;
                // store unit IDs in a separate key like "TruckUnits"
                if (!data[year][`${type}Units`]) data[year][`${type}Units`] = [];
                data[year][`${type}Units`].push(v.unitId);
            } else {
                // Fallback if type not in init
                data[year][type] = 1;
                data[year][`${type}Units`] = [v.unitId];
            }
        });

        return Object.values(data).sort((a: any, b: any) => parseInt(a.year) - parseInt(b.year));
    }, [activeVehicles]);

    // 3. Service Intensity (Logs per Month) + Completed Work Orders
    const serviceTrend = useMemo(() => {
        const months: Record<string, { service: number, repair: number }> = {};
        const now = new Date();
        // Init last 6 months
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = d.toLocaleString('default', { month: 'short' });
            months[key] = { service: 0, repair: 0 };
        }

        history.forEach(h => {
            const date = new Date(h.serviceDate);
            const diffTime = Math.abs(now.getTime() - date.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays < 180) {
                const key = date.toLocaleString('default', { month: 'short' });
                if (months[key]) months[key].service++;
            }
        });

        // Add Completed Work Orders
        orders.filter(o => o.status === 'Completed').forEach(o => {
            const date = new Date(o.createdAt); // Estimate completion based on creation for now if no completedAt
            const diffTime = Math.abs(now.getTime() - date.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            if (diffDays < 180) {
                const key = date.toLocaleString('default', { month: 'short' });
                if (months[key]) months[key].repair++;
            }
        });

        return Object.entries(months).map(([name, value]) => ({ name, service: value.service, repair: value.repair }));
    }, [history, orders]);

    // 4. Recent Activity Feed (Mixed)
    const recentActivity = useMemo(() => {
        const logs = history.map(h => ({
            type: 'Service',
            date: new Date(h.serviceDate),
            title: `Service: ${h.unitId}`,
            desc: h.reading,
            icon: CheckCircle,
            color: 'text-green-500 bg-green-100',
            unitId: h.unitId
        }));

        const completions = orders.filter(o => o.status === 'Completed').map(o => ({
            type: 'Repair',
            date: new Date(o.createdAt), // Using created for now
            title: `Repair: ${o.unitId}`,
            desc: o.task,
            icon: Wrench,
            color: 'text-purple-500 bg-purple-100',
            unitId: o.unitId
        }));

        const newOrders = orders.filter(o => o.status === 'Pending').map(o => ({
            type: 'Request',
            date: new Date(o.createdAt),
            title: `Request: ${o.unitId}`,
            desc: o.task,
            icon: AlertTriangle,
            color: 'text-yellow-500 bg-yellow-100',
            unitId: o.unitId
        }));

        return [...logs, ...completions, ...newOrders]
            .sort((a, b) => b.date.getTime() - a.date.getTime())
            .slice(0, 5);
    }, [history, orders]);


    const CustomAgeTooltip = ({ active, payload, label }: any) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-gray-800 border border-gray-700 p-3 rounded-lg shadow-xl text-white">
                    <p className="font-bold mb-2 border-b border-gray-600 pb-1">{label} Fleet</p>
                    {payload.map((entry: any, index: number) => {
                        const type = entry.name;
                        const count = entry.value;
                        if (count === 0) return null;

                        const units = entry.payload[`${type}Units`]?.join(', ');

                        return (
                            <div key={index} className="mb-2 last:mb-0">
                                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: entry.color }}>
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }}></div>
                                    {type}: {count}
                                </div>
                                <div className="text-[10px] text-gray-400 pl-4 max-w-[200px] break-words leading-tight mt-0.5">
                                    {units}
                                </div>
                            </div>
                        );
                    })}
                </div>
            );
        }
        return null;
    };

    // KPI Data Preparation
    const totalMonthlyMiles = vehicleStats
        .filter(v => v.type !== 'Skid Loader') // Exclude hours
        .reduce((acc, curr) => acc + (curr.dailyUsageRate * 30), 0);

    const dueForService = vehicleStats.filter(v => v.daysUntilDue < 30);
    const dueForServiceCount = dueForService.length;
    const dueForServiceList = dueForService.map(v => v.unitId).join(', ');

    const inactiveFleet = vehicles.filter(v => v.status === 'Inactive' || v.status === 'Wrecked');
    const inactiveFleetList = inactiveFleet.map(v => v.unitId).join(', ');

    return (
        <div className="space-y-6">

            {/* KPI Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between group relative">
                    <div>
                        <div className="text-sm font-medium text-gray-500">Fleet Utilization (Est.)</div>
                        <div className="text-2xl font-bold text-gray-900">{Math.round(totalMonthlyMiles).toLocaleString()} <span className="text-sm font-normal text-gray-500">miles/mo</span></div>
                    </div>
                    <div className="p-3 bg-blue-50 rounded-full text-blue-600">
                        <Gauge className="w-6 h-6" />
                    </div>
                </div>

                {/* Service Pipeline KPI */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between group relative cursor-help">
                    <div>
                        <div className="text-sm font-medium text-gray-500">Service Pipeline</div>
                        <div className="text-2xl font-bold text-gray-900">{dueForServiceCount} <span className="text-sm font-normal text-gray-500">units due soon</span></div>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-full text-orange-600">
                        <Wrench className="w-6 h-6" />
                    </div>

                    {/* Tooltip */}
                    {dueForServiceCount > 0 && (
                        <div className="absolute top-full left-0 mt-2 w-64 bg-gray-800 text-white text-xs rounded-lg p-3 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                            <div className="font-bold mb-1 text-orange-400">Due Soon:</div>
                            {dueForServiceList}
                        </div>
                    )}
                </div>

                {/* Active Fleet KPI */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between group relative cursor-help">
                    <div>
                        <div className="text-sm font-medium text-gray-500">Active Fleet</div>
                        <div className="text-2xl font-bold text-gray-900">{activeVehicles.length} <span className="text-sm font-normal text-gray-500">units</span></div>
                    </div>
                    <div className="p-3 bg-green-50 rounded-full text-green-600">
                        <Activity className="w-6 h-6" />
                    </div>

                    {/* Tooltip for Inactive */}
                    {inactiveFleet.length > 0 && (
                        <div className="absolute top-full right-0 mt-2 w-64 bg-gray-800 text-white text-xs rounded-lg p-3 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
                            <div className="font-bold mb-1 text-red-500">Inactive / Down:</div>
                            {inactiveFleetList}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Mobile Only: Quick Actions (Top) */}
                <div className="lg:hidden bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                    <div className="grid grid-cols-2 gap-3">
                        <Link href="/dashboard/schedule?action=new" className="flex flex-col items-center justify-center p-3 bg-blue-50 hover:bg-blue-100 rounded-lg text-blue-700 transition-colors group text-center">
                            <Plus className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">New Order</span>
                        </Link>
                        <Link href="/dashboard" className="flex flex-col items-center justify-center p-3 bg-gray-50 hover:bg-gray-100 rounded-lg text-gray-700 transition-colors group text-center">
                            <List className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">Fleet List</span>
                        </Link>
                    </div>
                </div>

                {/* Left Column (Main Charts) */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Chart 1: Hardest Working Fleet */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">😤 Hardest Working (Miles/Day)</h3>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart layout="vertical" data={usageLeaderboard} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" hide />
                                    <YAxis type="category" dataKey="unitId" width={60} tick={{ fontWeight: 'bold' }} />
                                    <Tooltip formatter={(value?: number) => [value ? `${value} miles/day` : '0', 'Usage Rate']} />
                                    <Bar dataKey="rate" fill="#3B82F6" radius={[0, 4, 4, 0]} barSize={30}>
                                        {usageLeaderboard.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={index === 0 ? '#1D4ED8' : '#3B82F6'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="text-xs text-center text-gray-400 mt-2">Based on avg. daily mileage between services</div>
                    </div>

                    {/* Chart 2: Service + Repair Volume */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">📈 Shop & Service Output (6 Months)</h3>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={serviceTrend}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                    <YAxis />
                                    <Tooltip cursor={{ fill: 'transparent' }} />
                                    <Legend />
                                    <Bar dataKey="service" name="Service Logs" stackId="a" fill="#22c55e" radius={[0, 0, 4, 4]} />
                                    <Bar dataKey="repair" name="Repairs Completed" stackId="a" fill="#a855f7" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Right Column (Side Widgets) */}
                <div className="space-y-6">
                    {/* Quick Actions (Desktop Only) */}
                    <div className="hidden lg:block bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                        <div className="grid grid-cols-2 gap-3">
                            <Link href="/dashboard/schedule?action=new" className="flex flex-col items-center justify-center p-3 bg-blue-50 hover:bg-blue-100 rounded-lg text-blue-700 transition-colors group text-center">
                                <Plus className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                                <span className="text-[10px] font-bold uppercase tracking-wider">New Order</span>
                            </Link>
                            <Link href="/dashboard" className="flex flex-col items-center justify-center p-3 bg-gray-50 hover:bg-gray-100 rounded-lg text-gray-700 transition-colors group text-center">
                                <List className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                                <span className="text-[10px] font-bold uppercase tracking-wider">Fleet List</span>
                            </Link>
                        </div>
                    </div>

                    {/* Fleet Health Pie */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col items-center">
                        <h3 className="text-lg font-bold text-gray-800 mb-2 w-full">🏥 Fleet Health</h3>
                        <div className="h-[200px] w-full relative">
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="text-center">
                                    <div className="text-2xl font-bold text-gray-900">{Math.round((vehicles.filter(v => v.status === 'Active').length / vehicles.length) * 100)}%</div>
                                    <div className="text-xs uppercase text-gray-400 font-bold">Active</div>
                                </div>
                            </div>
                            <FleetHealthChart vehicles={vehicles} />
                        </div>
                    </div>

                    {/* Shop Status Bar */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">🛠️ Shop Pipeline</h3>
                        <div className="h-[200px] w-full">
                            <ShopStatusBarChart orders={orders} />
                        </div>
                    </div>

                    {/* Recent Activity Feed */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                        <h3 className="text-lg font-bold text-gray-800 mb-4">⚡ Recent Activity</h3>
                        <div className="space-y-4">
                            {recentActivity.map((activity, i) => {
                                const Icon = activity.icon;
                                return (
                                    <Link href={`/dashboard/vehicles/${activity.unitId}`} key={i} className="flex gap-3 items-start p-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group">
                                        <div className={`p-2 rounded-lg shrink-0 ${activity.color} group-hover:scale-110 transition-transform`}>
                                            <Icon className="w-4 h-4" />
                                        </div>
                                        <div>
                                            <div className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition-colors">{activity.title}</div>
                                            <div className="text-xs text-gray-500 line-clamp-1">{activity.desc}</div>
                                            <div className="text-[10px] text-gray-400 mt-0.5">{format(activity.date, 'MMM d, h:mm a')}</div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Chart 3: Fleet Age Profile (Full Width) */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 lg:col-span-3">
                    <h3 className="text-lg font-bold text-gray-800 mb-4">🚜 Fleet Age Distribution</h3>
                    <div className="h-[350px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={ageProfile}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="year" />
                                <YAxis allowDecimals={false} />
                                <Tooltip content={<CustomAgeTooltip />} cursor={{ fill: 'transparent' }} />
                                <Legend />
                                <Bar dataKey="Truck" stackId="a" fill="#3B82F6" />
                                <Bar dataKey="Trailer" stackId="a" fill="#9CA3AF" />
                                <Bar dataKey="Skid Loader" stackId="a" fill="#F97316" />
                                <Bar dataKey="Car" stackId="a" fill="#10B981" />
                                <Bar dataKey="UTV" stackId="a" fill="#8B5CF6" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

            </div>
        </div>
    );
}
