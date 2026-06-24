import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { databases } from '../context/ThemeContext';
import { CONFIG } from '../config';
import { ID, Query, Client, Avatars } from 'appwrite';
import { Key, Copy, Check, Clock, XCircle, User as UserIcon, Shield, Mail } from 'lucide-react';

const client = new Client()
    .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
    .setProject(CONFIG.APPWRITE_PROJECT_ID);
const avatars = new Avatars(client);

const Dashboard = () => {
    const { user } = useAuth();
    const [status, setStatus] = useState('loading');
    const [apiKeyData, setApiKeyData] = useState(null);
    const [usecase, setUsecase] = useState('');
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);
    const [activeTab, setActiveTab] = useState('profile');

    useEffect(() => {
        if (user) {
            checkKeyStatus();
        }
    }, [user]);

    const checkKeyStatus = async () => {
        try {
            const response = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.equal('userId', user.$id), Query.limit(1)]
            );

            if (response.total > 0) {
                const doc = response.documents[0];
                setApiKeyData(doc);
                setStatus(doc.status);
            } else {
                setStatus('request');
            }
        } catch (error) {
            console.error(error);
            setStatus('request');
        }
    };

    const submitRequest = async () => {
        if (!usecase.trim()) return alert('Please describe your use case.');
        setSaving(true);
        try {
            await databases.createDocument(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                ID.unique(),
                {
                    userId: user.$id,
                    email: user.email,
                    status: 'pending',
                    usecase: usecase.trim(),
                    apiKey: null,
                }
            );
            setStatus('pending');
        } catch (error) {
            alert('Failed to submit request: ' + error.message);
        } finally {
            setSaving(false);
        }
    };

    const handleCopy = () => {
        if (apiKeyData?.apiKey) {
            navigator.clipboard.writeText(apiKeyData.apiKey);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const avatarUrl = user?.name ? avatars.getInitials(user.name, 200, 200).toString() : '';

    return (
        <div className="max-w-5xl mx-auto px-4 py-12">
            <div className="mb-10 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-extrabold mb-3 tracking-tight">Developer <span className="text-gradient">Dashboard</span></h1>
                    <p className="text-foreground/60 text-lg">Manage your account and API access securely.</p>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex space-x-1 bg-muted p-1 rounded-xl mb-8 w-fit mx-auto sm:mx-0 shadow-sm border border-border/50">
                <button
                    onClick={() => setActiveTab('profile')}
                    className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${activeTab === 'profile' ? 'bg-card text-primary shadow-sm ring-1 ring-border/50' : 'text-foreground/70 hover:text-foreground hover:bg-card/50'}`}
                >
                    <UserIcon className="w-4 h-4" /> Profile Details
                </button>
                <button
                    onClick={() => setActiveTab('api_keys')}
                    className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${activeTab === 'api_keys' ? 'bg-card text-primary shadow-sm ring-1 ring-border/50' : 'text-foreground/70 hover:text-foreground hover:bg-card/50'}`}
                >
                    <Key className="w-4 h-4" /> API Access
                </button>
            </div>

            <div className="mt-8">
                {activeTab === 'profile' && (
                    <div className="glass-panel p-8 rounded-2xl h-fit hover-lift max-w-2xl">
                        <div className="flex items-center gap-3 mb-8 pb-4 border-b border-border/40">
                            <Shield className="text-primary w-6 h-6" />
                            <h2 className="text-xl font-bold">Account Profile</h2>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-8 items-start">
                            <div className="shrink-0 flex flex-col items-center gap-3">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt="Avatar" className="w-28 h-28 rounded-full border-4 border-background shadow-xl object-cover ring-2 ring-primary/20" />
                                ) : (
                                    <div className="w-28 h-28 rounded-full bg-muted border-4 border-background shadow-xl flex items-center justify-center text-3xl font-bold text-foreground/50 ring-2 ring-border/50">
                                        ?
                                    </div>
                                )}
                                <span className="text-xs font-semibold text-primary/80 bg-primary/10 px-3 py-1 rounded-full uppercase tracking-wider">Verified User</span>
                            </div>

                            <div className="space-y-6 w-full">
                                <div>
                                    <label className="block text-sm font-semibold mb-2 text-foreground/80 flex items-center gap-2">
                                        <UserIcon className="w-4 h-4" /> Full Name
                                    </label>
                                    <input 
                                        type="text"
                                        value={user?.name || ''}
                                        readOnly
                                        className="w-full bg-muted/50 border border-border/60 rounded-xl px-4 py-3 text-foreground font-medium focus:outline-none cursor-not-allowed opacity-90"
                                    />
                                    <p className="text-xs text-foreground/50 mt-2 ml-1">Name is synced with your Google account.</p>
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold mb-2 text-foreground/80 flex items-center gap-2">
                                        <Mail className="w-4 h-4" /> Email Address
                                    </label>
                                    <input 
                                        type="email"
                                        value={user?.email || ''}
                                        readOnly
                                        className="w-full bg-muted/50 border border-border/60 rounded-xl px-4 py-3 text-foreground font-medium focus:outline-none cursor-not-allowed opacity-90"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'api_keys' && (
                    <div className="glass-panel p-8 rounded-2xl h-fit hover-lift max-w-2xl">
                        <div className="flex items-center gap-3 mb-8 pb-4 border-b border-border/40">
                            <Key className="text-primary w-6 h-6" />
                            <h2 className="text-xl font-bold">API Access</h2>
                        </div>

                        {status === 'loading' && (
                            <div className="animate-pulse space-y-4">
                                <div className="h-4 bg-border/50 rounded w-1/3"></div>
                                <div className="h-10 bg-border/30 rounded w-full"></div>
                            </div>
                        )}

                        {status === 'request' && (
                            <div className="bg-background/40 p-6 rounded-xl border border-border/50">
                                <p className="text-sm mb-4 text-foreground/80 font-medium">You don't have an API key yet. Please describe what you are building to request access.</p>
                                <textarea
                                    value={usecase}
                                    onChange={(e) => setUsecase(e.target.value)}
                                    placeholder="e.g. Building a transit app for daily commuters..."
                                    rows="4"
                                    className="w-full bg-background border border-border rounded-xl px-4 py-3 focus:ring-2 focus:ring-primary/50 outline-none transition-shadow resize-none mb-5 text-sm"
                                />
                                <button 
                                    onClick={submitRequest}
                                    disabled={saving}
                                    className="w-full bg-primary hover:bg-primary/90 text-white font-semibold px-4 py-3 rounded-xl transition-all shadow-lg hover:shadow-primary/20 active:scale-[0.98]"
                                >
                                    {saving ? 'Submitting...' : 'Submit Request'}
                                </button>
                            </div>
                        )}

                        {status === 'pending' && (
                            <div className="text-center py-10 bg-background/40 rounded-xl border border-border/50">
                                <Clock className="w-14 h-14 text-yellow-500 mx-auto mb-4 animate-pulse" />
                                <h3 className="font-bold text-xl mb-2">Request Pending</h3>
                                <p className="text-sm text-foreground/70 max-w-sm mx-auto">Your request is currently being reviewed by our administrators. We'll grant access soon.</p>
                            </div>
                        )}

                        {status === 'rejected' && (
                            <div className="text-center py-10 bg-red-500/5 rounded-xl border border-red-500/20">
                                <XCircle className="w-14 h-14 text-red-500 mx-auto mb-4" />
                                <h3 className="font-bold text-xl text-red-500 mb-2">Access Denied</h3>
                                <p className="text-sm text-foreground/70">Unfortunately, your request could not be approved at this time.</p>
                            </div>
                        )}

                        {status === 'approved' && (
                            <div className="space-y-6">
                                <div className="bg-green-500/10 text-green-700 dark:text-green-400 p-4 rounded-xl flex items-center gap-3 text-sm font-medium border border-green-500/30 shadow-inner">
                                    <div className="bg-green-500/20 p-1.5 rounded-full"><Check className="w-4 h-4" /></div>
                                    Your API key is active and ready to use in production.
                                </div>
                                
                                <div className="space-y-2">
                                    <label className="block text-sm font-bold text-foreground/80">x-api-key Header</label>
                                    <div className="flex gap-2 items-stretch">
                                        <code className="flex-1 bg-background/80 border border-border rounded-xl px-4 py-3 font-mono text-sm overflow-hidden text-ellipsis whitespace-nowrap shadow-inner flex items-center text-foreground/90">
                                            {apiKeyData?.apiKey}
                                        </code>
                                        <button 
                                            onClick={handleCopy}
                                            className="bg-primary hover:bg-primary/90 text-white px-5 rounded-xl transition-all flex items-center gap-2 font-semibold shrink-0 shadow-md active:scale-[0.98]"
                                        >
                                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                            {copied ? 'Copied' : 'Copy Key'}
                                        </button>
                                    </div>
                                    <p className="text-xs text-foreground/50 mt-2">Keep this key secret. Do not expose it in client-side code.</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
