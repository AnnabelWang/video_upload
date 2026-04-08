'use client';

import { useState, useCallback, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { ChunkedUploader, UploadFile } from '@/lib/uploader';
import { SUPPORTED_VIDEO_TYPES, SUPPORTED_EXTENSIONS, formatFileSize } from '@/lib/constants';
import { Upload, X, CheckCircle2, AlertCircle, Pause, Play, File, CloudUpload } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';

export default function UploadPage() {
    const [uploadQueue, setUploadQueue] = useState<UploadFile[]>([]);
    const uploaderRef = useRef<ChunkedUploader | null>(null);

    // Initialize uploader
    if (!uploaderRef.current) {
        uploaderRef.current = new ChunkedUploader({
            onProgress: (file) => {
                setUploadQueue((prev) =>
                    prev.map((f) => (f.id === file.id ? { ...file } : f))
                );
            },
            onComplete: (file) => {
                setUploadQueue((prev) =>
                    prev.map((f) => (f.id === file.id ? { ...file, status: 'completed', progress: 100 } : f))
                );
                toast.success(`${file.title} uploaded successfully!`);
            },
            onError: (file, error) => {
                setUploadQueue((prev) =>
                    prev.map((f) => (f.id === file.id ? { ...file, status: 'failed', error } : f))
                );
                toast.error(`Upload failed: ${error}`);
            },
        });
    }

    const onDrop = useCallback((acceptedFiles: globalThis.File[]) => {
        const newFiles: UploadFile[] = acceptedFiles
            .filter((file) => {
                if (!SUPPORTED_VIDEO_TYPES.includes(file.type)) {
                    toast.error(`${file.name}: Unsupported format. Use ${SUPPORTED_EXTENSIONS.join(', ')}`);
                    return false;
                }
                return true;
            })
            .map((file) => ({
                file,
                id: uuidv4(),
                title: file.name.replace(/\.[^.]+$/, ''),
                progress: 0,
                status: 'pending' as const,
                uploadedChunks: 0,
                totalChunks: 0,
                speed: 0,
            }));

        setUploadQueue((prev) => [...prev, ...newFiles]);

        // Start uploading each file
        newFiles.forEach((uploadFile) => {
            uploadFile.status = 'uploading';
            setUploadQueue((prev) =>
                prev.map((f) => (f.id === uploadFile.id ? { ...uploadFile } : f))
            );
            uploaderRef.current!.upload(uploadFile);
        });
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'video/mp4': ['.mp4'],
            'video/quicktime': ['.mov'],
            'video/x-msvideo': ['.avi'],
            'video/x-matroska': ['.mkv'],
        },
        multiple: true,
    });

    const handleCancel = async (fileId: string) => {
        await uploaderRef.current?.cancel(fileId);
        setUploadQueue((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, status: 'cancelled' as any } : f))
        );
        toast('Upload cancelled');
    };

    const handleRemove = (fileId: string) => {
        setUploadQueue((prev) => prev.filter((f) => f.id !== fileId));
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'completed': return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
            case 'failed': return <AlertCircle className="w-5 h-5 text-red-400" />;
            case 'uploading': return <CloudUpload className="w-5 h-5 text-primary-400 animate-pulse" />;
            default: return <File className="w-5 h-5 text-dark-400" />;
        }
    };

    const getProgressColor = (status: string) => {
        switch (status) {
            case 'completed': return 'bg-emerald-500';
            case 'failed': return 'bg-red-500';
            default: return 'bg-gradient-to-r from-primary-600 to-primary-400';
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-white">Upload Videos</h1>
                <p className="text-dark-400 mt-1">Drag and drop or browse files to upload. Supports MP4, MOV, AVI, MKV.</p>
            </div>

            {/* Drop Zone */}
            <div
                {...getRootProps()}
                className={`
          glass-card border-2 border-dashed p-12 text-center cursor-pointer
          transition-all duration-300
          ${isDragActive
                        ? 'border-primary-500 bg-primary-500/5 scale-[1.01]'
                        : 'border-white/10 hover:border-primary-500/50 hover:bg-white/[0.02]'
                    }
        `}
            >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center gap-4">
                    <div className={`w-20 h-20 rounded-2xl flex items-center justify-center transition-all ${isDragActive ? 'bg-primary-500/20 scale-110' : 'bg-white/5'
                        }`}>
                        <Upload className={`w-10 h-10 ${isDragActive ? 'text-primary-400' : 'text-dark-400'}`} />
                    </div>
                    <div>
                        <p className={`text-lg font-medium ${isDragActive ? 'text-primary-300' : 'text-white'}`}>
                            {isDragActive ? 'Drop files here' : 'Drag & drop video files here'}
                        </p>
                        <p className="text-sm text-dark-500 mt-1">
                            or click to browse • MP4, MOV, AVI, MKV • Up to 1TB per file
                        </p>
                    </div>
                </div>
            </div>

            {/* Upload Queue */}
            {uploadQueue.length > 0 && (
                <div className="mt-8 space-y-3">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-semibold text-white">
                            Upload Queue ({uploadQueue.filter(f => f.status === 'uploading').length} active)
                        </h2>
                        <button
                            onClick={() => setUploadQueue(prev => prev.filter(f => f.status === 'uploading'))}
                            className="text-sm text-dark-400 hover:text-dark-300"
                        >
                            Clear completed
                        </button>
                    </div>

                    {uploadQueue.map((file) => (
                        <div key={file.id} className="glass-card p-4 animate-slide-up">
                            <div className="flex items-center gap-4">
                                {getStatusIcon(file.status)}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between mb-1">
                                        <p className="text-sm font-medium text-white truncate">{file.title}</p>
                                        <div className="flex items-center gap-2 ml-4">
                                            <span className="text-xs text-dark-400">
                                                {formatFileSize(file.file.size)}
                                            </span>
                                            {file.status === 'uploading' && (
                                                <span className="text-xs text-primary-400 font-mono">
                                                    {file.progress}%
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full rounded-full transition-all duration-300 ${getProgressColor(file.status)} ${file.status === 'uploading' ? 'progress-bar-animated' : ''
                                                }`}
                                            style={{ width: `${file.progress}%` }}
                                        />
                                    </div>

                                    {/* Status info */}
                                    <div className="flex items-center justify-between mt-1">
                                        <span className="text-xs text-dark-500">
                                            {file.status === 'uploading' && file.speed > 0 && `${formatFileSize(file.speed)}/s • `}
                                            {file.status === 'uploading' && `${file.uploadedChunks}/${file.totalChunks} chunks`}
                                            {file.status === 'completed' && 'Upload complete'}
                                            {file.status === 'failed' && (file.error || 'Upload failed')}
                                            {file.status === 'pending' && 'Waiting...'}
                                        </span>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="flex items-center gap-1">
                                    {file.status === 'uploading' && (
                                        <button
                                            onClick={() => handleCancel(file.id)}
                                            className="p-2 text-dark-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                                            title="Cancel upload"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    )}
                                    {(file.status === 'completed' || file.status === 'failed') && (
                                        <button
                                            onClick={() => handleRemove(file.id)}
                                            className="p-2 text-dark-400 hover:text-dark-300 rounded-lg transition-colors"
                                            title="Remove"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
