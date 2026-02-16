'use client';

import { useState } from 'react';
import { cleanupDescriptions, normalizeUnitIds } from '@/lib/actions-tools';
import { Loader2, CheckCircle, AlertTriangle, Wand2, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';

export function DataDoctor() {
    const [isCleaning, setIsCleaning] = useState(false);
    const [isNormalizing, setIsNormalizing] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'info' | 'error', text: string } | null>(null);

    const handleCleanup = async () => {
        setIsCleaning(true);
        setMessage(null);
        try {
            const result = await cleanupDescriptions();
            if (result.success) {
                if (result.count > 0) {
                    setMessage({ type: 'success', text: `Successfully fixed spelling/grammar for ${result.count} vehicles.` });
                } else {
                    setMessage({ type: 'info', text: result.debug || "All descriptions look good! No changes needed." });
                }
            }
        } catch (error) {
            setMessage({ type: 'error', text: "Failed to run cleanup. Check console for details." });
            console.error(error);
        } finally {
            setIsCleaning(false);
        }
    };

    const handleNormalize = async () => {
        setIsNormalizing(true);
        setMessage(null);
        try {
            const result = await normalizeUnitIds();
            if (result.success) {
                if (result.count > 0) {
                    setMessage({ type: 'success', text: `Standardized Unit IDs for ${result.count} vehicles.` });
                } else {
                    setMessage({ type: 'info', text: result.debug || "All Unit IDs are already standardized." });
                }
            }
        } catch (error) {
            setMessage({ type: 'error', text: "Failed to normalize IDs. Check console for details." });
            console.error(error);
        } finally {
            setIsNormalizing(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 shadow-sm">
                <div className="flex items-start gap-4">
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl text-blue-600 dark:text-blue-400">
                        <Wand2 className="w-8 h-8" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Data Doctor</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                            Fix common data issues in your Google Sheet automatically.
                        </p>
                    </div>
                </div>

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                    {/* Spell Check */}
                    <button
                        onClick={handleCleanup}
                        disabled={isCleaning || isNormalizing}
                        className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-dashed border-gray-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-all group text-left disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <div className="p-3 bg-gray-100 dark:bg-slate-800 rounded-full group-hover:bg-blue-100 dark:group-hover:bg-blue-900/30 transition-colors">
                            {isCleaning ? <Loader2 className="w-6 h-6 animate-spin text-blue-600" /> : <div className="font-serif text-xl font-bold text-gray-700 dark:text-gray-300 group-hover:text-blue-600">Aa</div>}
                        </div>
                        <div className="text-center">
                            <div className="font-bold text-gray-900 dark:text-gray-100">Fix Spelling & Grammar</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">Capitalizes descriptions (e.g. "ford" → "Ford")</div>
                        </div>
                    </button>

                    {/* ID Normalizer */}
                    <button
                        onClick={handleNormalize}
                        disabled={isCleaning || isNormalizing}
                        className="flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-dashed border-gray-200 dark:border-slate-700 hover:border-green-500 dark:hover:border-green-500 hover:bg-green-50 dark:hover:bg-green-900/10 transition-all group text-left disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <div className="p-3 bg-gray-100 dark:bg-slate-800 rounded-full group-hover:bg-green-100 dark:group-hover:bg-green-900/30 transition-colors">
                            {isNormalizing ? <Loader2 className="w-6 h-6 animate-spin text-green-600" /> : <Tag className="w-6 h-6 text-gray-700 dark:text-gray-300 group-hover:text-green-600" />}
                        </div>
                        <div className="text-center">
                            <div className="font-bold text-gray-900 dark:text-gray-100">Standardize Unit IDs</div>
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">Ensures format matches type (e.g. "15" → "T-15")</div>
                        </div>
                    </button>
                </div>

                {/* Feedback Message */}
                {message && (
                    <div className={cn(
                        "mt-6 p-4 rounded-lg flex items-center gap-3 text-sm font-medium animate-in fade-in slide-in-from-top-2",
                        message.type === 'success' ? "bg-green-50 text-green-800 border border-green-200" :
                            message.type === 'error' ? "bg-red-50 text-red-800 border border-red-200" :
                                "bg-blue-50 text-blue-800 border border-blue-200"
                    )}>
                        {message.type === 'success' && <CheckCircle className="w-5 h-5 shrink-0" />}
                        {message.type === 'error' && <AlertTriangle className="w-5 h-5 shrink-0" />}
                        {message.type === 'info' && <CheckCircle className="w-5 h-5 shrink-0" />}
                        {message.text}
                    </div>
                )}
            </div>
        </div>
    );
}
