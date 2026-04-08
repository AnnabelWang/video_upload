'use client';

import { useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import { formatFileSize } from '@/lib/constants';
import { BarChart3, HardDrive, Users, Film } from 'lucide-react';

export default function AdminStoragePage() {
    const [stats, setStats] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await adminAPI.getStorageStats();
                setStats(response.data.data);
            } catch {
                // API unavailable
            } finally {
                setIsLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
            </div>
        );
    }

    const overviewCards = [
        { icon: Film, label: 'Total Videos', value: stats?.totalFiles || 0, color: 'text-blue-400', bg: 'bg-blue-500/10' },
        { icon: HardDrive, label: 'Total Storage', value: formatFileSize(stats?.totalSize || 0), color: 'text-primary-400', bg: 'bg-primary-500/10' },
        { icon: Users, label: 'Active Uploaders', value: stats?.userCount || 0, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    ];

    return (
        <div className="animate-fade-in">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    <BarChart3 className="w-8 h-8 text-primary-400" />
                    Storage Statistics
                </h1>
                <p className="text-dark-400 mt-1">Global storage usage overview</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {overviewCards.map((card, i) => (
                    <div key={i} className="glass-card p-6 animate-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
                        <div className="flex items-center gap-4">
                            <div className={`w-14 h-14 ${card.bg} rounded-2xl flex items-center justify-center`}>
                                <card.icon className={`w-7 h-7 ${card.color}`} />
                            </div>
                            <div>
                                <p className="text-sm text-dark-400">{card.label}</p>
                                <p className="text-2xl font-bold text-white">{card.value}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Usage by Format */}
            {stats?.usedByFormat && Object.keys(stats.usedByFormat).length > 0 && (
                <div className="glass-card p-6">
                    <h3 className="text-lg font-semibold text-white mb-6">Storage by Format</h3>
                    <div className="space-y-4">
                        {Object.entries(stats.usedByFormat).map(([format, data]: [string, any]) => {
                            const percentage = stats.totalSize > 0 ? (data.size / stats.totalSize) * 100 : 0;
                            return (
                                <div key={format}>
                                    <div className="flex items-center justify-between text-sm mb-2">
                                        <span className="text-dark-300">{format}</span>
                                        <span className="text-dark-400">
                                            {data.count} files • {formatFileSize(data.size)}
                                        </span>
                                    </div>
                                    <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-primary-600 to-primary-400 rounded-full transition-all duration-500"
                                            style={{ width: `${Math.max(percentage, 2)}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
