'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { videoAPI } from '@/lib/api';
import { formatFileSize, formatDate, VIDEO_STATUS_COLORS, VIDEO_STATUS_LABELS } from '@/lib/constants';
import { ArrowLeft, Download, Trash2, Film, Clock, HardDrive, User, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

export default function VideoDetailPage() {
    const { id } = useParams();
    const router = useRouter();
    const [video, setVideo] = useState<any>(null);
    const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchVideo = async () => {
            try {
                const response = await videoAPI.get(parseInt(id as string));
                setVideo(response.data.data.video);
                setPlaybackUrl(response.data.data.playbackUrl);
            } catch {
                toast.error('Failed to load video');
                router.push('/dashboard/videos');
            } finally {
                setIsLoading(false);
            }
        };
        fetchVideo();
    }, [id, router]);

    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this video?')) return;
        try {
            await videoAPI.delete(video.id);
            toast.success('Video deleted');
            router.push('/dashboard/videos');
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Delete failed');
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-8 h-8 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (!video) return null;

    return (
        <div className="animate-fade-in">
            <button
                onClick={() => router.back()}
                className="flex items-center gap-2 text-dark-400 hover:text-white mb-6 transition-colors"
            >
                <ArrowLeft className="w-4 h-4" />
                Back to Library
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Video Player */}
                <div className="lg:col-span-2">
                    <div className="glass-card overflow-hidden">
                        {playbackUrl ? (
                            <video
                                controls
                                className="w-full aspect-video bg-black"
                                src={playbackUrl}
                            >
                                Your browser does not support the video tag.
                            </video>
                        ) : (
                            <div className="w-full aspect-video bg-dark-800/50 flex items-center justify-center">
                                <div className="text-center">
                                    <Film className="w-16 h-16 text-dark-600 mx-auto mb-4" />
                                    <p className="text-dark-400">Video preview not available</p>
                                    <p className="text-xs text-dark-600 mt-1">Status: {video.status}</p>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-6">
                        <h1 className="text-2xl font-bold text-white">{video.title}</h1>
                        <div className="flex items-center gap-4 mt-2 text-sm text-dark-400">
                            <span className={VIDEO_STATUS_COLORS[video.status]}>
                                {VIDEO_STATUS_LABELS[video.status]}
                            </span>
                            <span>Uploaded {formatDate(video.createdAt)}</span>
                        </div>
                    </div>
                </div>

                {/* Video Meta */}
                <div className="space-y-6">
                    <div className="glass-card p-6">
                        <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4">Details</h3>
                        <div className="space-y-4">
                            {[
                                { icon: HardDrive, label: 'File Size', value: formatFileSize(video.fileSize) },
                                { icon: Film, label: 'Format', value: video.mimeType },
                                { icon: User, label: 'Uploader', value: video.user?.name || 'Unknown' },
                                { icon: Calendar, label: 'Uploaded', value: formatDate(video.createdAt) },
                                { icon: Clock, label: 'File Name', value: video.fileName },
                            ].map((item, i) => (
                                <div key={i} className="flex items-start gap-3">
                                    <item.icon className="w-4 h-4 text-dark-500 mt-0.5" />
                                    <div>
                                        <p className="text-xs text-dark-500">{item.label}</p>
                                        <p className="text-sm text-white break-all">{item.value}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="glass-card p-6 space-y-3">
                        <h3 className="text-sm font-semibold text-dark-300 uppercase tracking-wider mb-4">Actions</h3>
                        {playbackUrl && (
                            <a
                                href={playbackUrl}
                                download
                                className="btn-secondary w-full flex items-center justify-center gap-2 py-2.5"
                            >
                                <Download className="w-4 h-4" />
                                Download
                            </a>
                        )}
                        <button
                            onClick={handleDelete}
                            className="btn-danger w-full flex items-center justify-center gap-2 py-2.5"
                        >
                            <Trash2 className="w-4 h-4" />
                            Delete Video
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
