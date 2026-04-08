'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { videoAPI } from '@/lib/api';
import { formatFileSize, formatDate, VIDEO_STATUS_COLORS, VIDEO_STATUS_LABELS } from '@/lib/constants';
import { useAuth } from '@/contexts/AuthContext';
import { Video, Search, Trash2, Play, Film, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function VideoLibraryPage() {
    const { user } = useAuth();
    const [videos, setVideos] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [isLoading, setIsLoading] = useState(true);

    const fetchVideos = async (page = 1) => {
        setIsLoading(true);
        try {
            const response = await videoAPI.list({
                page,
                limit: 12,
                search: search || undefined,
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

    useEffect(() => {
        fetchVideos();
    }, [statusFilter]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        fetchVideos(1);
    };

    const handleDelete = async (videoId: number) => {
        if (!confirm('Are you sure you want to delete this video?')) return;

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
                    <h1 className="text-3xl font-bold text-white">Video Library</h1>
                    <p className="text-dark-400 mt-1">{pagination.total} videos total</p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 mb-6">
                <form onSubmit={handleSearch} className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="input-field pl-11"
                        placeholder="Search videos..."
                    />
                </form>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="input-field w-auto min-w-[150px]"
                >
                    <option value="">All statuses</option>
                    <option value="ready">Ready</option>
                    <option value="uploading">Uploading</option>
                    <option value="failed">Failed</option>
                </select>
            </div>

            {/* Video Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="glass-card h-48 animate-pulse" />
                    ))}
                </div>
            ) : videos.length === 0 ? (
                <div className="glass-card p-12 text-center">
                    <Video className="w-16 h-16 text-dark-600 mx-auto mb-4" />
                    <p className="text-dark-400">No videos found</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {videos.map((video: any) => (
                            <div key={video.id} className="glass-card-hover overflow-hidden group animate-slide-up">
                                {/* Thumbnail */}
                                <div className="relative h-40 bg-dark-800/50 flex items-center justify-center">
                                    <Film className="w-12 h-12 text-dark-600" />
                                    {video.status === 'ready' && (
                                        <Link
                                            href={`/dashboard/videos/${video.id}`}
                                            className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <div className="w-14 h-14 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center">
                                                <Play className="w-6 h-6 text-white ml-1" />
                                            </div>
                                        </Link>
                                    )}
                                    <span className={`absolute top-3 right-3 ${VIDEO_STATUS_COLORS[video.status] || 'badge-info'}`}>
                                        {VIDEO_STATUS_LABELS[video.status] || video.status}
                                    </span>
                                </div>

                                {/* Info */}
                                <div className="p-4">
                                    <Link href={`/dashboard/videos/${video.id}`}>
                                        <h3 className="font-medium text-white truncate hover:text-primary-300 transition-colors">
                                            {video.title}
                                        </h3>
                                    </Link>
                                    <div className="flex items-center justify-between mt-2">
                                        <div className="text-xs text-dark-500">
                                            <span>{formatFileSize(video.fileSize)}</span>
                                            <span className="mx-1">•</span>
                                            <span>{formatDate(video.createdAt)}</span>
                                        </div>
                                        {(user?.role === 'admin' || video.userId === user?.id) && (
                                            <button
                                                onClick={() => handleDelete(video.id)}
                                                className="p-1.5 text-dark-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                                title="Delete"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                    {video.user && (
                                        <p className="text-xs text-dark-600 mt-1">by {video.user.name}</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="flex items-center justify-center gap-4 mt-8">
                            <button
                                onClick={() => fetchVideos(pagination.page - 1)}
                                disabled={pagination.page <= 1}
                                className="btn-secondary py-2 px-4 disabled:opacity-30"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-sm text-dark-400">
                                Page {pagination.page} of {pagination.totalPages}
                            </span>
                            <button
                                onClick={() => fetchVideos(pagination.page + 1)}
                                disabled={pagination.page >= pagination.totalPages}
                                className="btn-secondary py-2 px-4 disabled:opacity-30"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}
