'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { videoAPI } from '@/lib/api';
import { formatFileSize, formatDate, VIDEO_STATUS_COLORS, VIDEO_STATUS_LABELS } from '@/lib/constants';
import { Upload, Video, HardDrive, TrendingUp, ArrowRight, Film } from 'lucide-react';

interface DashboardStats {
    totalFiles: number;
    totalSize: number;
    recentVideos: any[];
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<DashboardStats>({ totalFiles: 0, totalSize: 0, recentVideos: [] });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [storageRes, videosRes] = await Promise.all([
                    videoAPI.getStorageStats(),
                    videoAPI.list({ limit: 5 }),
                ]);
                setStats({
                    totalFiles: storageRes.data.data.totalFiles,
                    totalSize: storageRes.data.data.totalSize,
                    recentVideos: videosRes.data.data.videos,
                });
            } catch {
                // Fallback for when API is not available
            } finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, []);

    const isUploader = user?.role === 'uploader' || user?.role === 'admin';

    const statCards = [
        {
            icon: Video,
            label: 'Total Videos',
            value: stats.totalFiles.toString(),
            color: 'from-blue-500 to-cyan-500',
            bgColor: 'bg-blue-500/10',
        },
        {
            icon: HardDrive,
            label: 'Storage Used',
            value: formatFileSize(stats.totalSize),
            color: 'from-primary-500 to-purple-500',
            bgColor: 'bg-primary-500/10',
        },
        {
            icon: TrendingUp,
            label: 'Account Type',
            value: user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : '',
            color: 'from-emerald-500 to-green-500',
            bgColor: 'bg-emerald-500/10',
        },
    ];

    return (
        <div className="animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white">
                        Welcome back, <span className="gradient-text">{user?.name}</span>
                    </h1>
                    <p className="text-dark-400 mt-1">Here&apos;s what&apos;s happening with your videos</p>
                </div>
                {isUploader && (
                    <Link href="/dashboard/upload" className="btn-primary flex items-center gap-2">
                        <Upload className="w-4 h-4" />
                        Upload Video
                    </Link>
                )}
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {statCards.map((card, i) => (
                    <div key={i} className="glass-card p-6 animate-slide-up" style={{ animationDelay: `${i * 100}ms` }}>
                        <div className="flex items-center gap-4">
                            <div className={`w-14 h-14 ${card.bgColor} rounded-2xl flex items-center justify-center`}>
                                <card.icon className={`w-7 h-7 bg-gradient-to-r ${card.color} bg-clip-text text-transparent`} style={{ color: undefined }} />
                            </div>
                            <div>
                                <p className="text-sm text-dark-400">{card.label}</p>
                                <p className="text-2xl font-bold text-white">{isLoading ? '...' : card.value}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Recent Videos */}
            <div className="glass-card">
                <div className="flex items-center justify-between p-6 border-b border-white/5">
                    <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                        <Film className="w-5 h-5 text-primary-400" />
                        Recent Videos
                    </h2>
                    <Link href="/dashboard/videos" className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1">
                        View All <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>

                {isLoading ? (
                    <div className="p-12 text-center text-dark-400">Loading...</div>
                ) : stats.recentVideos.length === 0 ? (
                    <div className="p-12 text-center">
                        <Video className="w-16 h-16 text-dark-600 mx-auto mb-4" />
                        <p className="text-dark-400 mb-2">No videos yet</p>
                        {isUploader && (
                            <Link href="/dashboard/upload" className="btn-primary text-sm inline-block">
                                Upload Your First Video
                            </Link>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-white/5">
                        {stats.recentVideos.map((video: any) => (
                            <Link
                                key={video.id}
                                href={`/dashboard/videos/${video.id}`}
                                className="flex items-center gap-4 p-4 hover:bg-white/[0.02] transition-colors"
                            >
                                <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center">
                                    <Film className="w-6 h-6 text-dark-400" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium text-white truncate">{video.title}</p>
                                    <p className="text-xs text-dark-500">{formatFileSize(video.fileSize)} • {formatDate(video.createdAt)}</p>
                                </div>
                                <span className={VIDEO_STATUS_COLORS[video.status] || 'badge-info'}>
                                    {VIDEO_STATUS_LABELS[video.status] || video.status}
                                </span>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
