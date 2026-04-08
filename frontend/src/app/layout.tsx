import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import { Toaster } from 'react-hot-toast';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'VideoVault — Cloud Video Upload Platform',
    description: 'Enterprise-grade video upload platform with chunked uploads, role-based access, and Alibaba Cloud OSS integration.',
    keywords: 'video upload, cloud storage, OSS, chunked upload, video management',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className="dark">
            <body className={inter.className}>
                <AuthProvider>
                    {children}
                    <Toaster
                        position="top-right"
                        toastOptions={{
                            duration: 4000,
                            style: {
                                background: '#1e293b',
                                color: '#f1f5f9',
                                border: '1px solid rgba(255,255,255,0.1)',
                                borderRadius: '12px',
                            },
                            success: {
                                iconTheme: { primary: '#10b981', secondary: '#f1f5f9' },
                            },
                            error: {
                                iconTheme: { primary: '#ef4444', secondary: '#f1f5f9' },
                            },
                        }}
                    />
                </AuthProvider>
            </body>
        </html>
    );
}
