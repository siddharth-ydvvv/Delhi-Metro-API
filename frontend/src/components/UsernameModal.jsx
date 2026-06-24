import React, { useState, useEffect } from 'react';
import { User, Check, AlertCircle, Loader2, Sparkles } from 'lucide-react';
import { databases } from '../context/ThemeContext';
import { CONFIG } from '../config';
import { Query, ID } from 'appwrite';

const UsernameModal = ({ isOpen, user, onSave }) => {
    const [username, setUsername] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState('');
    const [available, setAvailable] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (isOpen && user) {
            // Generate suggestions
            const nameBase = user.name ? user.name.replace(/\s+/g, '').toLowerCase() : 'user';
            const emailBase = user.email ? user.email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '') : 'dev';
            
            setSuggestions([
                `${nameBase}${Math.floor(Math.random() * 1000)}`,
                `${emailBase}_dev`,
                `${nameBase}_${Math.floor(Math.random() * 100)}`
            ]);
        }
    }, [isOpen, user]);

    // Debounce username check
    useEffect(() => {
        if (!isOpen || !username) {
            setAvailable(false);
            setError('');
            return;
        }

        const formatted = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
        if (formatted !== username) {
            setError('Only lowercase letters, numbers, and underscores allowed.');
            setAvailable(false);
            return;
        }
        if (formatted.length < 3) {
            setError('Username must be at least 3 characters.');
            setAvailable(false);
            return;
        }

        setError('');
        setChecking(true);
        setAvailable(false);

        const timer = setTimeout(async () => {
            try {
                const res = await databases.listDocuments(
                    CONFIG.APPWRITE_DATABASE_ID,
                    CONFIG.APPWRITE_COLLECTION_ID,
                    [Query.equal('status', 'profile'), Query.equal('apiKey', formatted), Query.limit(1)]
                );
                if (res.total > 0) {
                    setError('This username is already taken.');
                    setAvailable(false);
                } else {
                    setAvailable(true);
                }
            } catch (e) {
                setError('Failed to check availability.');
            } finally {
                setChecking(false);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [username, isOpen]);

    const handleSave = async () => {
        if (!available || checking || saving) return;
        setSaving(true);
        try {
            // Get user's profile document or create one
            let profileDocId = null;
            const res = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.equal('status', 'profile'), Query.equal('userId', user.$id), Query.limit(1)]
            );

            if (res.total > 0) {
                profileDocId = res.documents[0].$id;
                await databases.updateDocument(
                    CONFIG.APPWRITE_DATABASE_ID,
                    CONFIG.APPWRITE_COLLECTION_ID,
                    profileDocId,
                    { apiKey: username }
                );
            } else {
                await databases.createDocument(
                    CONFIG.APPWRITE_DATABASE_ID,
                    CONFIG.APPWRITE_COLLECTION_ID,
                    ID.unique(),
                    {
                        userId: user.$id,
                        email: user.email,
                        status: 'profile',
                        usecase: JSON.stringify({ limit: 4, decreaseReason: '' }),
                        apiKey: username
                    }
                );
            }

            onSave(username);
        } catch (e) {
            setError('Failed to save username: ' + e.message);
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen || !user) return null;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-background/90 backdrop-blur-md">
            <div className="bg-card w-full max-w-md rounded-3xl border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-300">
                <div className="p-8 text-center border-b border-border/50 bg-muted/20">
                    <div className="bg-primary/10 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <User className="w-8 h-8 text-primary" />
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight mb-2">Choose your Username</h2>
                    <p className="text-foreground/70 text-sm">This will be your unique developer handle across the Metro Routes API platform.</p>
                </div>

                <div className="p-8">
                    <div className="mb-6">
                        <label className="block text-sm font-bold mb-2 ml-1">Unique Username</label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground/50 font-bold">@</span>
                            <input 
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="siddharth_dev"
                                className={`w-full bg-background border ${error ? 'border-red-500/50 focus:ring-red-500/20' : available ? 'border-green-500/50 focus:ring-green-500/20' : 'border-border focus:ring-primary/20'} rounded-xl pl-10 pr-12 py-3.5 font-medium outline-none focus:ring-4 transition-all`}
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2">
                                {checking ? <Loader2 className="w-5 h-5 text-primary animate-spin" /> : 
                                 available ? <Check className="w-5 h-5 text-green-500" /> : 
                                 error ? <AlertCircle className="w-5 h-5 text-red-500" /> : null}
                            </div>
                        </div>
                        {error && <p className="text-red-500 text-xs font-semibold mt-2 ml-1">{error}</p>}
                        {available && <p className="text-green-500 text-xs font-semibold mt-2 ml-1">This username is available!</p>}
                    </div>

                    <div className="mb-8">
                        <label className="block text-xs font-bold text-foreground/50 uppercase tracking-wider mb-3 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Suggested Handles</label>
                        <div className="flex flex-wrap gap-2">
                            {suggestions.map((sug, i) => (
                                <button 
                                    key={i}
                                    onClick={() => setUsername(sug)}
                                    className="bg-muted hover:bg-muted/80 border border-border/50 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors active:scale-95"
                                >
                                    @{sug}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button 
                        onClick={handleSave}
                        disabled={!available || saving || checking}
                        className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-primary/20 transition-all active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
                    >
                        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Claim Username'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default UsernameModal;
