'use client';

import { useEffect, useState } from 'react';
import { adminAPI } from '@/lib/api';
import { formatDate } from '@/lib/constants';
import { Users, Shield, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLE_BADGES: Record<string, string> = {
    admin: 'badge bg-purple-500/10 text-purple-400 border border-purple-500/20',
    uploader: 'badge bg-blue-500/10 text-blue-400 border border-blue-500/20',
    viewer: 'badge bg-dark-500/10 text-dark-300 border border-dark-500/20',
};

export default function AdminUsersPage() {
    const [users, setUsers] = useState<any[]>([]);
    const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
    const [isLoading, setIsLoading] = useState(true);

    const fetchUsers = async (page = 1) => {
        setIsLoading(true);
        try {
            const response = await adminAPI.listUsers({ page, limit: 20 });
            setUsers(response.data.data.users);
            setPagination(response.data.data.pagination);
        } catch {
            // API unavailable
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => { fetchUsers(); }, []);

    const handleRoleChange = async (userId: number, newRole: string) => {
        try {
            await adminAPI.updateUserRole(userId, newRole);
            toast.success('Role updated');
            fetchUsers(pagination.page);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update role');
        }
    };

    const handleStatusToggle = async (userId: number, currentStatus: boolean) => {
        try {
            await adminAPI.updateUserStatus(userId, !currentStatus);
            toast.success(`User ${!currentStatus ? 'activated' : 'deactivated'}`);
            fetchUsers(pagination.page);
        } catch (error: any) {
            toast.error(error.response?.data?.message || 'Failed to update status');
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <Users className="w-8 h-8 text-primary-400" />
                        User Management
                    </h1>
                    <p className="text-dark-400 mt-1">{pagination.total} users total</p>
                </div>
            </div>

            <div className="glass-card overflow-hidden">
                <table className="w-full">
                    <thead>
                        <tr className="border-b border-white/5">
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">User</th>
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Role</th>
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Status</th>
                            <th className="text-left text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Joined</th>
                            <th className="text-right text-xs font-semibold text-dark-400 uppercase tracking-wider p-4">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                                <tr key={i} className="table-row">
                                    <td colSpan={5} className="p-4"><div className="h-6 bg-white/5 rounded animate-pulse" /></td>
                                </tr>
                            ))
                        ) : (
                            users.map((u) => (
                                <tr key={u.id} className="table-row">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-purple-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                                                {u.name?.charAt(0).toUpperCase() || 'U'}
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-white">{u.name}</p>
                                                <p className="text-xs text-dark-500">{u.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <select
                                            value={u.role}
                                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                            className="text-xs bg-transparent border border-white/10 rounded-lg px-2 py-1 text-dark-300 focus:outline-none focus:ring-1 focus:ring-primary-500"
                                        >
                                            <option value="admin" className="bg-dark-800">Admin</option>
                                            <option value="uploader" className="bg-dark-800">Uploader</option>
                                            <option value="viewer" className="bg-dark-800">Viewer</option>
                                        </select>
                                    </td>
                                    <td className="p-4">
                                        <span className={u.isActive ? 'badge-success' : 'badge-danger'}>
                                            {u.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-sm text-dark-400">{formatDate(u.createdAt)}</td>
                                    <td className="p-4 text-right">
                                        <button
                                            onClick={() => handleStatusToggle(u.id, u.isActive)}
                                            className={`text-xs px-3 py-1 rounded-lg transition-colors ${u.isActive
                                                    ? 'text-red-400 hover:bg-red-500/10'
                                                    : 'text-emerald-400 hover:bg-emerald-500/10'
                                                }`}
                                        >
                                            {u.isActive ? 'Deactivate' : 'Activate'}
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
                            onClick={() => fetchUsers(pagination.page - 1)}
                            disabled={pagination.page <= 1}
                            className="btn-secondary py-1.5 px-3 text-sm disabled:opacity-30"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-sm text-dark-400">
                            Page {pagination.page} of {pagination.totalPages}
                        </span>
                        <button
                            onClick={() => fetchUsers(pagination.page + 1)}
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
