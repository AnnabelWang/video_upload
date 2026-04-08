import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor — attach JWT
api.interceptors.request.use(
    (config) => {
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('accessToken');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor — handle 401 and token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            try {
                const refreshToken = localStorage.getItem('refreshToken');
                if (!refreshToken) {
                    throw new Error('No refresh token');
                }

                const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                    refreshToken,
                });

                const { accessToken } = response.data.data;
                localStorage.setItem('accessToken', accessToken);

                originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                return api(originalRequest);
            } catch {
                // Refresh failed — logout
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
                if (typeof window !== 'undefined') {
                    window.location.href = '/login';
                }
                return Promise.reject(error);
            }
        }

        return Promise.reject(error);
    }
);

export default api;

// ============================================
// API Functions
// ============================================

// Auth
export const authAPI = {
    register: (data: { email: string; password: string; name?: string; role?: string }) =>
        api.post('/auth/register', data),
    login: (data: { email: string; password: string }) =>
        api.post('/auth/login', data),
    logout: (refreshToken?: string) =>
        api.post('/auth/logout', { refreshToken }),
    refresh: (refreshToken: string) =>
        api.post('/auth/refresh', { refreshToken }),
    forgotPassword: (email: string) =>
        api.post('/auth/forgot-password', { email }),
    resetPassword: (token: string, newPassword: string) =>
        api.post('/auth/reset-password', { token, newPassword }),
    getProfile: () =>
        api.get('/auth/me'),
};

// Videos
export const videoAPI = {
    list: (params?: { page?: number; limit?: number; search?: string; status?: string }) =>
        api.get('/videos', { params }),
    get: (id: number) =>
        api.get(`/videos/${id}`),
    delete: (id: number) =>
        api.delete(`/videos/${id}`),
    getStorageStats: () =>
        api.get('/videos/storage/stats'),
    initUpload: (data: { fileName: string; fileSize: number; mimeType: string; title?: string }) =>
        api.post('/videos/upload/init', data),
    uploadChunk: (sessionId: number, chunkIndex: number, chunkData: Blob) => {
        const formData = new FormData();
        formData.append('chunk', chunkData);
        formData.append('chunkIndex', chunkIndex.toString());
        return api.put(`/videos/upload/${sessionId}/chunk`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 120000, // 2 min timeout for chunks
        });
    },
    getUploadStatus: (sessionId: number) =>
        api.get(`/videos/upload/${sessionId}/status`),
    completeUpload: (sessionId: number) =>
        api.post(`/videos/upload/${sessionId}/complete`),
    abortUpload: (sessionId: number) =>
        api.delete(`/videos/upload/${sessionId}/abort`),
};

// Admin
export const adminAPI = {
    listUsers: (params?: { page?: number; limit?: number }) =>
        api.get('/admin/users', { params }),
    updateUserRole: (userId: number, role: string) =>
        api.patch(`/admin/users/${userId}/role`, { role }),
    updateUserStatus: (userId: number, isActive: boolean) =>
        api.patch(`/admin/users/${userId}/status`, { isActive }),
    getStorageStats: () =>
        api.get('/admin/storage'),
    listAllVideos: (params?: { page?: number; limit?: number; status?: string }) =>
        api.get('/admin/videos', { params }),
};
