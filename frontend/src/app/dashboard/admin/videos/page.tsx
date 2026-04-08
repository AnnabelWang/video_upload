'use client';

import { useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import { videoAPI } from '@/lib/api';
import { formatFileSize, formatDate, VIDEO_STATUS_COLORS, VIDEO_STATUS_LABELS } from '@/lib/constants';
import { Shield, Film, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminVideosPage() {
    const [videos, setVideos] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [statusFilter, setStatusFilter] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const fetchVideos = async (page = 1) => {
        setIsLoading(true);
        try {
            const response = await adminAPI.listAllVideos({
                page,
                limit: 20,
                status: statusFilter || undefined,
            });
            setVideos(response.data.data.videos);
            setPagination(response.data.data.pagination);
        } catch {
            // API unavailable
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchVideos(); }, [statusFilter]);

    const handleDelete = async (videoId: number) => {
        if (!confirm('Delete this video?')) return;
        try {
            await videoAPI.delete(videoId);
            toast.success('Video deleted');
            fetchVideos(pagination.page);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Delete failed');
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <Shield className="w-8 h-8 text-primary-400" />
                        Video Moderation
                    </h1>
                    <p className="text-dark-400 mt-1">{pagination.total} videos total</p>
                </div>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="input-field w-auto min-w-[150px]"
                >
                    <option value="">All</option>
                    <option value="ready">Ready</option>
                    <option value="uploading">Uploading</option>
                    <option value="failed">Failed</option>
                    <option value="deleted">Deleted</option>
                </select>
            </div>

            <div className="glass-card overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-white/5">
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Video</th>
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Uploader</th>
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Size</th>
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Status</th>
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Date</th>
                            <th className="text-right text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <tr key={i} className="table-row">
                                    <td colSpan={6} className="p-4"><div className="h-6 bg-white/5 rounded animate-pulse" /></td>
                                </tr>
                            ))
                        ) : (
                            videos.map((v) => (
                                <tr key={v.id} className="table-row">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <Film className="w-5 h-5 text-dark-500" />
                                            <span className="text-sm text-white truncate max-w-[200px]">{v.title}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 text-sm text-dark-400">{v.user?.name || 'Unknown'}</td>
                                    <td className="p-4 text-sm text-dark-400">{formatFileSize(v.fileSize)}</td>
                                    <td className="p-4">
                                        <span className={VIDEO_STATUS_COLORS[v.status] || 'badge-info'}>
                                            {VIDEO_STATUS_LABELS[v.status] || v.status}
                                        </span>
                                    </td>
                                    <td className="p-4 text-sm text-dark-400">{formatDate(v.createdAt)}</td>
                                    <td className="p-4 text-right">
                                        <button
                                            onClick={() => handleDelete(v.id)}
                                            className="p-2 text-dark-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                {pagination.totalPages > 1 && (
                    <div className="flex items-center justify-center gap-4 p-4 border-t border-white/5">
                        <button
                            onClick={() => fetchVideos(pagination.page - 1)}
                            disabled={pagination.page <= 1}
                            className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-30"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-sm text-dark-400">Page {pagination.page} of {pagination.totalPages}</span>
                        <button
                            onClick={() => fetchVideos(pagination.page + 1)}
                            disabled={pagination.page >= pagination.totalPages}
                            className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-30"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
