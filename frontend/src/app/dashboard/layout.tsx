'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import {
    CloudUpload, LayoutDashboard, Upload, Video, Settings,
    Users, BarChart3, LogOut, ChevronRight, Shield,
} from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, isLoading, isAuthenticated, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push('/login');
        }
    }, [isLoading, isAuthenticated, router]);

    if (isLoading) {
        return (
            <div className="min-h-screen bg-dark-950 flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
            </div>
        );
    }

    if (!isAuthenticated || !user) return null;

    const isAdmin = user.role === 'admin';
    const isUploader = user.role === 'uploader' || isAdmin;

    const navItems = [
        { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
        ...(isUploader ? [{ href: '/dashboard/upload', icon: Upload, label: 'Upload' }] : []),
        { href: '/dashboard/videos', icon: Video, label: 'Video Library' },
        ...(isAdmin ? [
            { href: '/dashboard/admin/users', icon: Users, label: 'User Management' },
            { href: '/dashboard/admin/videos', icon: Shield, label: 'Video Moderation' },
            { href: '/dashboard/admin/storage', icon: BarChart3, label: 'Storage Stats' },
        ] : []),
    ];

    const handleLogout = async () => {
        await logout();
        router.push('/login');
    };

    return (
        <div className="min-h-screen bg-dark-950 flex">
            {/* Sidebar */}
            <aside className="w-72 border-r border-white/5 bg-dark-900/50 flex flex-col">
                {/* Logo */}
                <div className="p-6 border-b border-white/5">
                    <Link href="/dashboard" className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-500 rounded-xl flex items-center justify-center">
                            <CloudUpload className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xl font-bold gradient-text">VideoVault</span>
                    </Link>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => {
                        const isActive = pathname === item.href;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={isActive ? 'sidebar-link-active' : 'sidebar-link'}
                            >
                                <item.icon className="w-5 h-5" />
                                <span className="flex-1">{item.label}</span>
                                {isActive && <ChevronRight className="w-4 h-4 text-primary-400" />}
                            </Link>
                        );
                    })}
                </nav>

                {/* User Card */}
                <div className="p-4 border-t border-white/5">
                    <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
                        <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-purple-500 rounded-full flex items-center justify-center text-sm font-bold text-white">
                            {user.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">{user.name}</p>
                            <p className="text-xs text-dark-400 capitalize">{user.role}</p>
                        </div>
                        <button
                            onClick={handleLogout}
                            className="p-2 text-dark-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
                            title="Logout"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-auto">
                <div className="max-w-7xl mx-auto p-8">
                    {children}
                </div>
            </main>
        </div>
    );
}
