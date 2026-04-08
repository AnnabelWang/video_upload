'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { Upload, Shield, Zap, CloudUpload } from 'lucide-react';

export default function HomePage() {
    const { isAuthenticated, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && isAuthenticated) {
            router.push('/dashboard');
        }
    }, [isAuthenticated, isLoading, router]);

    return (
        <div className="min-h-screen bg-dark-950 flex flex-col">
            {/* Gradient Background */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-500/20 rounded-full blur-[120px]" />
                <div className="absolute top-1/2 -left-40 w-80 h-80 bg-purple-500/20 rounded-full blur-[120px]" />
                <div className="absolute -bottom-40 right-1/3 w-80 h-80 bg-blue-500/10 rounded-full blur-[120px]" />
            </div>

            {/* Nav */}
            <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto w-full">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-500 rounded-xl flex items-center justify-center">
                        <CloudUpload className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-2xl font-bold gradient-text">VideoVault</span>
                </div>
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => router.push('/login')}
                        className="btn-secondary text-sm"
                    >
                        Sign In
                    </button>
                    <button
                        onClick={() => router.push('/register')}
                        className="btn-primary text-sm"
                    >
                        Get Started
                    </button>
                </div>
            </nav>

            {/* Hero */}
            <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-8 text-center -mt-20">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-500/10 border border-primary-500/20 rounded-full mb-8 animate-fade-in">
                    <Zap className="w-4 h-4 text-primary-400" />
                    <span className="text-sm text-primary-300 font-medium">Enterprise-Grade Video Platform</span>
                </div>

                <h1 className="text-5xl md:text-7xl font-extrabold mb-6 leading-tight animate-fade-in">
                    <span className="text-white">Upload Videos </span>
                    <br />
                    <span className="gradient-text">At Scale</span>
                </h1>

                <p className="text-lg md:text-xl text-dark-400 max-w-2xl mb-12 animate-fade-in">
                    Chunked uploads, resumable transfers, and enterprise security.
                    Powered by Alibaba Cloud OSS with role-based access control.
                </p>

                <div className="flex items-center gap-4 animate-slide-up">
                    <button
                        onClick={() => router.push('/register')}
                        className="btn-primary px-8 py-3 text-lg"
                    >
                        Start Uploading
                    </button>
                    <button
                        onClick={() => router.push('/login')}
                        className="btn-secondary px-8 py-3 text-lg"
                    >
                        Sign In
                    </button>
                </div>

                {/* Feature Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 max-w-4xl w-full animate-slide-up">
                    {[
                        {
                            icon: Upload,
                            title: 'Chunked Upload',
                            desc: 'TB-scale files with parallel chunks, auto-retry, and resume support.',
                        },
                        {
                            icon: Shield,
                            title: 'Role-Based Access',
                            desc: 'Fine-grained permissions for uploaders, viewers, and administrators.',
                        },
                        {
                            icon: Zap,
                            title: 'Cloud Native',
                            desc: 'Alibaba Cloud OSS integration with presigned URLs for secure streaming.',
                        },
                    ].map((feature, i) => (
                        <div key={i} className="glass-card-hover p-6 text-left">
                            <div className="w-12 h-12 bg-primary-500/10 rounded-xl flex items-center justify-center mb-4">
                                <feature.icon className="w-6 h-6 text-primary-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                            <p className="text-sm text-dark-400">{feature.desc}</p>
                        </div>
                    ))}
                </div>
            </main>

            {/* Footer */}
            <footer className="relative z-10 text-center py-8 text-dark-500 text-sm">
                VideoVault © {new Date().getFullYear()} — Built with Next.js & Express
            </footer>
        </div>
    );
}
