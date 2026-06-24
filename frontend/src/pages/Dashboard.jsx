import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { databases } from '../context/ThemeContext';
import { CONFIG } from '../config';
import { ID, Query } from 'appwrite';
import { Key, Copy, Check, Clock, XCircle, User as UserIcon } from 'lucide-react';
import { account } from '../context/AuthContext';

const Dashboard = () => {
    const { user, checkSession } = useAuth();
    const [status, setStatus] = useState('loading');
    const [apiKeyData, setApiKeyData] = useState(null);
    const [usecase, setUsecase] = useState('');
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);

    const [editName, setEditName] = useState(user?.name || '');

    useEffect(() => {
        if (user) {
            checkKeyStatus();
            setEditName(user.name || '');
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

    const handleSaveName = async () => {
        setSaving(true);
        try {
            await account.updateName(editName);
            await checkSession();
            alert('Name updated successfully!');
        } catch (e) {
            alert(e.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto px-4 py-12">
            <h1 className="text-3xl font-bold mb-2">User Dashboard</h1>
            <p className="text-foreground/60 mb-10">Manage your account and API access.</p>

            <div className="grid md:grid-cols-2 gap-8">
                {/* Profile Card */}
                <div className="glass p-8 rounded-xl h-fit">
                    <div className="flex items-center gap-3 mb-6">
                        <UserIcon className="text-primary w-6 h-6" />
                        <h2 className="text-xl font-bold">Account Profile</h2>
                    </div>
                    
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">Display Name</label>
                            <input 
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="w-full bg-background border border-border rounded-lg px-4 py-2 focus:ring-2 focus:ring-primary/50 outline-none transition-shadow"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">Email Address</label>
                            <input 
                                type="email"
                                value={user?.email || ''}
                                disabled
                                className="w-full bg-muted border border-border rounded-lg px-4 py-2 opacity-70 cursor-not-allowed"
                            />
                        </div>
                        <button 
                            onClick={handleSaveName}
                            disabled={saving}
                            className="bg-primary hover:bg-primary/90 text-white font-medium px-4 py-2 rounded-lg transition-colors mt-2"
                        >
                            {saving ? 'Saving...' : 'Save Profile'}
                        </button>
                    </div>
                </div>

                {/* API Key Card */}
                <div className="glass p-8 rounded-xl h-fit">
                    <div className="flex items-center gap-3 mb-6">
                        <Key className="text-primary w-6 h-6" />
                        <h2 className="text-xl font-bold">API Access</h2>
                    </div>

                    {status === 'loading' && <div className="animate-pulse flex space-x-4"><div className="h-4 bg-border rounded w-3/4"></div></div>}

                    {status === 'request' && (
                        <div>
                            <p className="text-sm mb-4">You don't have an API key yet. Please describe what you are building to request access.</p>
                            <textarea
                                value={usecase}
                                onChange={(e) => setUsecase(e.target.value)}
                                placeholder="e.g. Building a transit app for daily commuters..."
                                rows="4"
                                className="w-full bg-background border border-border rounded-lg px-4 py-3 focus:ring-2 focus:ring-primary/50 outline-none transition-shadow resize-none mb-4"
                            />
                            <button 
                                onClick={submitRequest}
                                disabled={saving}
                                className="w-full bg-primary hover:bg-primary/90 text-white font-medium px-4 py-2.5 rounded-lg transition-colors"
                            >
                                {saving ? 'Submitting...' : 'Submit Request'}
                            </button>
                        </div>
                    )}

                    {status === 'pending' && (
                        <div className="text-center py-6">
                            <Clock className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
                            <h3 className="font-semibold text-lg">Request Pending</h3>
                            <p className="text-sm text-foreground/70 mt-1">Your request is currently being reviewed by our administrators. Check back soon.</p>
                        </div>
                    )}

                    {status === 'rejected' && (
                        <div className="text-center py-6">
                            <XCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
                            <h3 className="font-semibold text-lg text-red-500">Access Denied</h3>
                            <p className="text-sm text-foreground/70 mt-1">Unfortunately, your request could not be approved at this time.</p>
                        </div>
                    )}

                    {status === 'approved' && (
                        <div>
                            <div className="bg-green-500/10 text-green-600 dark:text-green-400 p-3 rounded-lg flex items-center gap-2 mb-6 text-sm font-medium border border-green-500/20">
                                <Check className="w-4 h-4" /> Your API key is active and ready to use.
                            </div>
                            
                            <label className="block text-sm font-medium mb-1 text-foreground/80">x-api-key Header</label>
                            <div className="flex gap-2">
                                <code className="flex-1 bg-background border border-border rounded-lg px-4 py-2.5 font-mono text-sm overflow-hidden text-ellipsis whitespace-nowrap">
                                    {apiKeyData?.apiKey}
                                </code>
                                <button 
                                    onClick={handleCopy}
                                    className="bg-primary/10 text-primary hover:bg-primary/20 px-3 rounded-lg transition-colors flex items-center gap-2 font-medium shrink-0"
                                >
                                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                                    {copied ? 'Copied' : 'Copy'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
