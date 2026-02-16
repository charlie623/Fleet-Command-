import { DataDoctor } from '@/components/settings/DataDoctor';

export default function SettingsPage() {
    return (
        <div className="min-h-screen bg-gray-50/30 dark:bg-slate-950 pb-20">
            <main className="container mx-auto px-4 py-8 max-w-4xl">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">Settings</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Manage application preferences and data tools.</p>
                </div>

                <div className="space-y-8">
                    <section>
                        <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 px-1">Data Management</h2>
                        <DataDoctor />
                    </section>
                </div>
            </main>
        </div>
    );
}
