'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authAPI } from '@/lib/api';
import { CloudUpload, Mail, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSent, setIsSent] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            await authAPI.forgotPassword(email);
            setIsSent(true);
            toast.success('If the email exists, a reset link has been sent.');
        } catch {
            toast.error('Something went wrong. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-dark-950 flex items-center justify-center px-4">
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 right-1/3 w-80 h-80 bg-primary-500/15 rounded-full blur-[120px]" />
            </div>

            <div className="relative z-10 w-full max-w-md">
                <div className="text-center mb-8">
                    <Link href="/" className="inline-flex items-center gap-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-purple-500 rounded-xl flex items-center justify-center">
                            <CloudUpload className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-3xl font-bold gradient-text">VideoVault</span>
                    </Link>
                </div>

                <div className="glass-card p-8">
                    {isSent ? (
                        <div className="text-center">
                            <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Mail className="w-8 h-8 text-emerald-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white mb-2">Check your email</h2>
                            <p className="text-dark-400 mb-6">
                                If an account exists with {email}, you&apos;ll receive a password reset link.
                            </p>
                            <Link href="/login" className="btn-primary inline-block">
                                Back to Sign In
                            </Link>
                        </div>
                    ) : (
                        <>
                            <h2 className="text-2xl font-bold text-white mb-2">Forgot password?</h2>
                            <p className="text-dark-400 mb-8">Enter your email and we&apos;ll send you a reset link.</p>

                            <form onSubmit={handleSubmit} className="space-y-5">
                                <div>
                                    <label className="block text-sm font-medium text-dark-300 mb-2">Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="input-field pl-11"
                                            placeholder="your@email.com"
                                            required
                                        />
                                    </div>
                                </div>

                                <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">
                                    {isSubmitting ? 'Sending...' : 'Send Reset Link'}
                                </button>
                            </form>

                            <Link
                                href="/login"
                                className="flex items-center justify-center gap-2 text-sm text-dark-400 hover:text-dark-300 mt-6"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                Back to sign in
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
