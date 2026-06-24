import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { databases } from '../context/ThemeContext';
import { CONFIG } from '../config';
import { ID, Query, Client, Avatars } from 'appwrite';
import { Key, Copy, Check, Clock, XCircle, User as UserIcon, Shield, Mail, BookOpen, History, ChevronLeft, ChevronRight, Activity, AlertTriangle } from 'lucide-react';
import AlertModal from '../components/AlertModal';
import UsernameModal from '../components/UsernameModal';
import { useNotifications } from '../context/NotificationContext';

const client = new Client()
    .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
    .setProject(CONFIG.APPWRITE_PROJECT_ID);
const avatars = new Avatars(client);

const Dashboard = () => {
    const { user, isAdmin } = useAuth();
    const [status, setStatus] = useState('loading');
    const [apiKeyData, setApiKeyData] = useState(null);
    const [usecase, setUsecase] = useState('');
    const [saving, setSaving] = useState(false);
    const [copied, setCopied] = useState(false);
    const [copiedSnippet, setCopiedSnippet] = useState('');
    const [activeTab, setActiveTab] = useState('profile');
    const [modalConfig, setModalConfig] = useState({ isOpen: false, title: '', message: '', type: 'info' });
    const { sendNotification } = useNotifications();
    
    // Username states
    const [username, setUsername] = useState(null);
    const [showUsernameModal, setShowUsernameModal] = useState(false);

    // New state for limits and history
    const [history, setHistory] = useState([]);
    const [historyPage, setHistoryPage] = useState(1);
    const historyPerPage = 4;
    const [rateLimit, setRateLimit] = useState(4);
    const [decreaseReason, setDecreaseReason] = useState('');
    const [weekUsage, setWeekUsage] = useState(0);

    useEffect(() => {
        if (user) {
            checkKeyStatus();
        }
    }, [user]);

    const checkKeyStatus = async () => {
        try {
            let globalLimit = 4;
            try {
                const globRes = await databases.listDocuments(
                    CONFIG.APPWRITE_DATABASE_ID,
                    CONFIG.APPWRITE_COLLECTION_ID,
                    [Query.equal('status', 'global_config'), Query.limit(1)]
                );
                if (globRes.total > 0) {
                    const data = JSON.parse(globRes.documents[0].usecase);
                    if (data.defaultLimit) globalLimit = data.defaultLimit;
                }
            } catch(e) {}

            let finalLimit = globalLimit;
            let currentReason = '';
            let currentUsername = null;
            try {
                const profileRes = await databases.listDocuments(
                    CONFIG.APPWRITE_DATABASE_ID,
                    CONFIG.APPWRITE_COLLECTION_ID,
                    [Query.equal('status', 'profile'), Query.equal('userId', user.$id), Query.limit(1)]
                );
                if (profileRes.total > 0) {
                    const data = JSON.parse(profileRes.documents[0].usecase);
                    if (typeof data.limit === 'number') finalLimit = data.limit;
                    if (data.decreaseReason) currentReason = data.decreaseReason;
                    if (profileRes.documents[0].apiKey) currentUsername = profileRes.documents[0].apiKey;
                }
            } catch(e) {}

            setUsername(currentUsername);
            if (!currentUsername) {
                setShowUsernameModal(true);
            }

            setRateLimit(finalLimit);
            setDecreaseReason(currentReason);

            const response = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.equal('userId', user.$id), Query.orderDesc('$createdAt'), Query.limit(50)]
            );

            const filteredHistory = response.documents.filter(d => ['pending', 'approved', 'rejected'].includes(d.status));
            setHistory(filteredHistory);

            if (filteredHistory.length > 0) {
                const doc = filteredHistory[0];
                setApiKeyData(doc);
                setStatus(doc.status);
            } else {
                setStatus('request');
            }

            const oneWeekAgo = new Date();
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
            const usedThisWeek = filteredHistory.filter(d => new Date(d.$createdAt) >= oneWeekAgo).length;
            setWeekUsage(usedThisWeek);

        } catch (error) {
            console.error(error);
            setStatus('request');
        }
    };

    const submitRequest = async () => {
        if (!usecase.trim()) {
            return setModalConfig({ isOpen: true, title: 'Input Required', message: 'Please describe your use case to request access.', type: 'error' });
        }
        if (weekUsage >= rateLimit) {
            return setModalConfig({ isOpen: true, title: 'Rate Limit Exceeded', message: `You have reached your limit of ${rateLimit} requests per week. ${decreaseReason ? 'Reason: ' + decreaseReason : ''}`, type: 'error' });
        }
        setSaving(true);
        try {
            let locationStr = 'Unknown Location';
            try {
                const res = await fetch('https://ipapi.co/json/');
                const geo = await res.json();
                if (geo.city && geo.country_name) {
                    locationStr = `${geo.city}, ${geo.country_name}`;
                }
            } catch (e) {
                console.warn('Failed to fetch location', e);
            }

            const usecasePayload = {
                name: user.name || 'Developer',
                text: usecase.trim(),
                location: locationStr,
                message: ''
            };

            await databases.createDocument(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                ID.unique(),
                {
                    userId: user.$id,
                    email: user.email,
                    status: 'pending',
                    usecase: JSON.stringify(usecasePayload),
                    apiKey: null,
                }
            );
            setStatus('pending');
            sendNotification('admin', 'admin@system', 'New API Key Request', `A new request from ${user.email} is pending approval.`, 'info');
        } catch (error) {
            setModalConfig({ isOpen: true, title: 'Error', message: 'Failed to submit request: ' + error.message, type: 'error' });
        } finally {
            setSaving(false);
        }
    };

    const handleCopy = () => {
        if (!apiKeyData) return;
        navigator.clipboard.writeText(apiKeyData.apiKey);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleCopySnippet = (type, text) => {
        navigator.clipboard.writeText(text);
        setCopiedSnippet(type);
        setTimeout(() => setCopiedSnippet(''), 2000);
    };

    const avatarUrl = user?.name ? avatars.getInitials(user.name, 200, 200).toString() : '';

    let adminMessage = null;
    if (apiKeyData && apiKeyData.usecase) {
        try {
            const parsed = JSON.parse(apiKeyData.usecase);
            if (parsed && typeof parsed === 'object' && parsed.message) {
                adminMessage = parsed.message;
            }
        } catch (e) {
            // Raw string, no message
        }
    }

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
                {!isAdmin && (
                    <>
                        <button
                            onClick={() => setActiveTab('api_keys')}
                            className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${activeTab === 'api_keys' ? 'bg-card text-primary shadow-sm ring-1 ring-border/50' : 'text-foreground/70 hover:text-foreground hover:bg-card/50'}`}
                        >
                            <Key className="w-4 h-4" /> API Access
                        </button>
                        <button
                            onClick={() => setActiveTab('api_docs')}
                            className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${activeTab === 'api_docs' ? 'bg-card text-primary shadow-sm ring-1 ring-border/50' : 'text-foreground/70 hover:text-foreground hover:bg-card/50'}`}
                        >
                            <BookOpen className="w-4 h-4" /> Code Snippets
                        </button>
                        <button
                            onClick={() => setActiveTab('history')}
                            className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${activeTab === 'history' ? 'bg-card text-primary shadow-sm ring-1 ring-border/50' : 'text-foreground/70 hover:text-foreground hover:bg-card/50'}`}
                        >
                            <History className="w-4 h-4" /> History
                        </button>
                    </>
                )}
                {isAdmin && (
                    <button
                        onClick={() => setActiveTab('admin_redirect')}
                        className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${activeTab === 'admin_redirect' ? 'bg-card text-accent shadow-sm ring-1 ring-border/50' : 'text-foreground/70 hover:text-foreground hover:bg-card/50'}`}
                    >
                        <Shield className="w-4 h-4" /> Admin Controls
                    </button>
                )}
            </div>

            <div className="mt-8">
                {activeTab === 'profile' && (
                    <div className="glass-panel p-8 rounded-2xl h-fit max-w-2xl">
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
                                        <span className="ml-auto bg-green-500/10 text-green-500 text-xs font-bold px-2 py-1 rounded-md border border-green-500/20">Free Tier</span>
                                    </label>
                                    <input 
                                        type="text"
                                        value={user?.name || ''}
                                        readOnly
                                        className="w-full bg-muted/50 border border-border/60 rounded-xl px-4 py-3 text-foreground font-medium focus:outline-none cursor-not-allowed opacity-90"
                                    />
                                    <p className="text-xs text-foreground/50 mt-2 ml-1">Name is synced with your Google account.</p>
                                </div>
                                
                                {username && (
                                    <div>
                                        <label className="block text-sm font-semibold mb-2 text-foreground/80 flex items-center gap-2">
                                            <span className="text-primary font-bold">@</span> Developer Handle
                                        </label>
                                        <div className="flex gap-2 items-center bg-muted/50 border border-border/60 rounded-xl px-4 py-3 opacity-90">
                                            <span className="font-mono text-sm font-bold text-primary">@{username}</span>
                                        </div>
                                    </div>
                                )}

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
                    <div className="glass-panel p-8 rounded-2xl h-fit max-w-2xl">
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
                                <p className="text-sm text-foreground/70 mb-4">Unfortunately, your request could not be approved at this time.</p>
                                {adminMessage && (
                                    <div className="bg-red-500/10 p-4 rounded-lg inline-block text-left border border-red-500/20 max-w-sm mb-4">
                                        <p className="text-xs font-bold text-red-500 uppercase tracking-wider mb-1">Reason for Rejection:</p>
                                        <p className="text-sm font-medium text-red-600 dark:text-red-400">{adminMessage}</p>
                                    </div>
                                )}
                                <div>
                                    <button 
                                        onClick={() => {
                                            setUsecase('');
                                            setStatus('request');
                                        }}
                                        className="bg-red-500 hover:bg-red-600 text-white font-semibold px-6 py-2.5 rounded-xl transition-all shadow-md active:scale-95"
                                    >
                                        Submit New Request
                                    </button>
                                </div>
                            </div>
                        )}

                        {status === 'approved' && (
                            <div className="space-y-6">
                                {adminMessage && (
                                    <div className="bg-accent/10 text-accent p-4 rounded-xl text-sm font-medium border border-accent/20 shadow-inner">
                                        <p className="font-bold mb-1">Admin Message:</p>
                                        <p>{adminMessage}</p>
                                    </div>
                                )}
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

                {activeTab === 'api_docs' && (
                    <div className="glass-panel p-8 rounded-2xl h-fit w-full">
                        <div className="flex items-center gap-3 mb-8 pb-4 border-b border-border/40">
                            <BookOpen className="text-primary w-6 h-6" />
                            <h2 className="text-xl font-bold">API Integration Guide</h2>
                        </div>

                        {status === 'approved' ? (
                            <div className="space-y-10">
                                <div>
                                    <h3 className="font-bold text-xl mb-3 text-foreground border-b border-border/50 pb-2">Overview</h3>
                                    <p className="text-foreground/80 leading-relaxed mb-4">
                                        Welcome to the Delhi Metro API! This RESTful API allows you to integrate real-time metro routing, station information, and fare calculations directly into your application. 
                                        Below is a comprehensive guide to help you get started quickly.
                                    </p>
                                    
                                    <div className="bg-muted/30 border border-border/50 rounded-xl p-5 mb-4">
                                        <h4 className="font-bold text-sm text-foreground/70 uppercase tracking-wider mb-2">Base URL</h4>
                                        <code className="text-primary font-mono text-sm bg-primary/10 px-3 py-1.5 rounded-lg">https://metro-routes-api.onrender.com/api/v2</code>
                                    </div>
                                    
                                    <div className="bg-muted/30 border border-border/50 rounded-xl p-5">
                                        <h4 className="font-bold text-sm text-foreground/70 uppercase tracking-wider mb-2">Authentication</h4>
                                        <p className="text-sm text-foreground/80 mb-3">All API requests require your unique API key to be passed in the headers.</p>
                                        <div className="bg-[#1e1e1e] rounded-lg p-3 overflow-x-auto">
                                            <pre className="text-[#d4d4d4] font-mono text-sm">x-api-key: {apiKeyData?.apiKey}</pre>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-bold text-xl mb-4 text-foreground border-b border-border/50 pb-2">Code Snippets</h3>
                                    <p className="text-foreground/70 text-sm mb-4">Personalized examples using your active key to get you started immediately.</p>
                                    
                                    <div className="space-y-5">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                                    <h4 className="font-bold text-sm">cURL</h4>
                                                </div>
                                                <button 
                                                    onClick={() => handleCopySnippet('curl', `curl -X GET "https://metro-routes-api.onrender.com/api/v2/route?from=DWSE&to=HUCC" \\\n  -H "x-api-key: ${apiKeyData?.apiKey}"`)}
                                                    className="text-xs flex items-center gap-1.5 text-foreground/50 hover:text-foreground transition-colors bg-muted/50 hover:bg-muted px-2 py-1 rounded-md"
                                                >
                                                    {copiedSnippet === 'curl' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                                    {copiedSnippet === 'curl' ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                            <div className="bg-[#1e1e1e] rounded-xl p-4 overflow-x-auto border border-border/30">
                                                <pre className="text-[#d4d4d4] font-mono text-sm leading-relaxed">
<span className="text-[#c586c0]">curl</span> -X GET <span className="text-[#ce9178]">"https://metro-routes-api.onrender.com/api/v2/route?from=DWSE&to=HUCC"</span> \
  -H <span className="text-[#ce9178]">"x-api-key: {apiKeyData?.apiKey}"</span>
                                                </pre>
                                            </div>
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                                                    <h4 className="font-bold text-sm">Python (Requests)</h4>
                                                </div>
                                                <button 
                                                    onClick={() => handleCopySnippet('python', `import requests\n\nurl = "https://metro-routes-api.onrender.com/api/v2/route"\nheaders = {\n    "x-api-key": "${apiKeyData?.apiKey}"\n}\nparams = {\n    "from": "DWSE",\n    "to": "HUCC"\n}\n\nresponse = requests.get(url, headers=headers, params=params)\nprint(response.json())`)}
                                                    className="text-xs flex items-center gap-1.5 text-foreground/50 hover:text-foreground transition-colors bg-muted/50 hover:bg-muted px-2 py-1 rounded-md"
                                                >
                                                    {copiedSnippet === 'python' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                                    {copiedSnippet === 'python' ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                            <div className="bg-[#1e1e1e] rounded-xl p-4 overflow-x-auto border border-border/30">
                                                <pre className="text-[#d4d4d4] font-mono text-sm leading-relaxed">
<span className="text-[#c586c0]">import</span> requests

url = <span className="text-[#ce9178]">"https://metro-routes-api.onrender.com/api/v2/route"</span>
headers = <span className="text-[#dcdcaa]">{"{"}</span>
    <span className="text-[#ce9178]">"x-api-key"</span>: <span className="text-[#ce9178]">"{apiKeyData?.apiKey}"</span>
<span className="text-[#dcdcaa]">{"}"}</span>
params = <span className="text-[#dcdcaa]">{"{"}</span>
    <span className="text-[#ce9178]">"from"</span>: <span className="text-[#ce9178]">"DWSE"</span>,
    <span className="text-[#ce9178]">"to"</span>: <span className="text-[#ce9178]">"HUCC"</span>
<span className="text-[#dcdcaa]">{"}"}</span>

response = requests.get(url, headers=headers, params=params)
<span className="text-[#569cd6]">print</span>(response.json())
                                                </pre>
                                            </div>
                                        </div>

                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                                    <h4 className="font-bold text-sm">Node.js (Fetch)</h4>
                                                </div>
                                                <button 
                                                    onClick={() => handleCopySnippet('node', `const url = "https://metro-routes-api.onrender.com/api/v2/route?from=DWSE&to=HUCC";\n\nconst response = await fetch(url, {\n    headers: {\n        "x-api-key": "${apiKeyData?.apiKey}"\n    }\n});\n\nconst data = await response.json();\nconsole.log(data);`)}
                                                    className="text-xs flex items-center gap-1.5 text-foreground/50 hover:text-foreground transition-colors bg-muted/50 hover:bg-muted px-2 py-1 rounded-md"
                                                >
                                                    {copiedSnippet === 'node' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                                    {copiedSnippet === 'node' ? 'Copied' : 'Copy'}
                                                </button>
                                            </div>
                                            <div className="bg-[#1e1e1e] rounded-xl p-4 overflow-x-auto border border-border/30">
                                                <pre className="text-[#d4d4d4] font-mono text-sm leading-relaxed">
<span className="text-[#569cd6]">const</span> url = <span className="text-[#ce9178]">"https://metro-routes-api.onrender.com/api/v2/route?from=DWSE&to=HUCC"</span>;

<span className="text-[#569cd6]">const</span> response = <span className="text-[#c586c0]">await</span> <span className="text-[#dcdcaa]">fetch</span>(url, <span className="text-[#dcdcaa]">{"{"}</span>
    <span className="text-[#9cdcfe]">headers</span>: <span className="text-[#dcdcaa]">{"{"}</span>
        <span className="text-[#ce9178]">"x-api-key"</span>: <span className="text-[#ce9178]">"{apiKeyData?.apiKey}"</span>
    <span className="text-[#dcdcaa]">{"}"}</span>
<span className="text-[#dcdcaa]">{"}"}</span>);

<span className="text-[#569cd6]">const</span> data = <span className="text-[#c586c0]">await</span> response.<span className="text-[#dcdcaa]">json</span>();
<span className="text-[#4fc1ff]">console</span>.<span className="text-[#dcdcaa]">log</span>(data);
                                                </pre>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-bold text-xl mb-4 text-foreground border-b border-border/50 pb-2">Endpoints</h3>
                                    
                                    <div className="space-y-4">
                                        <div className="bg-background border border-border/60 rounded-xl overflow-hidden shadow-sm hover-lift">
                                            <div className="p-4 border-b border-border/40 bg-muted/20 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <span className="bg-blue-500/10 text-blue-600 font-bold px-2 py-1 rounded text-xs">GET</span>
                                                    <code className="font-mono text-sm font-bold">/route</code>
                                                </div>
                                            </div>
                                            <div className="p-4">
                                                <p className="text-sm text-foreground/80 mb-3">Calculates the optimal route between two stations including interchanges and travel time.</p>
                                                <div className="text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-wider">Query Parameters</div>
                                                <ul className="text-sm space-y-1 text-foreground/80 list-disc list-inside ml-2">
                                                    <li><code className="text-primary">from</code> (required): Source station code (e.g. DWSE)</li>
                                                    <li><code className="text-primary">to</code> (required): Destination station code (e.g. HUCC)</li>
                                                </ul>
                                            </div>
                                        </div>

                                        <div className="bg-background border border-border/60 rounded-xl overflow-hidden shadow-sm hover-lift">
                                            <div className="p-4 border-b border-border/40 bg-muted/20 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <span className="bg-blue-500/10 text-blue-600 font-bold px-2 py-1 rounded text-xs">GET</span>
                                                    <code className="font-mono text-sm font-bold">/stations</code>
                                                </div>
                                            </div>
                                            <div className="p-4">
                                                <p className="text-sm text-foreground/80 mb-3">Returns a list of all active metro stations, their codes, and line associations.</p>
                                                <div className="text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-wider">Query Parameters</div>
                                                <ul className="text-sm space-y-1 text-foreground/80 list-disc list-inside ml-2">
                                                    <li><code className="text-primary">line</code> (optional): Filter stations by color line (e.g. yellow, blue)</li>
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="font-bold text-xl mb-4 text-foreground border-b border-border/50 pb-2">Rate Limits & Errors</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="bg-muted/30 rounded-xl p-5 border border-border/50">
                                            <h4 className="font-bold mb-2 flex items-center gap-2"><Activity className="w-4 h-4 text-primary" /> Rate Limiting</h4>
                                            <p className="text-sm text-foreground/80 leading-relaxed">
                                                Your API calls are subject to rate limiting. Default limits are 100 requests per minute per IP. 
                                                If you exceed this, you will receive a <code className="bg-background border px-1 py-0.5 rounded text-xs">429 Too Many Requests</code> response.
                                            </p>
                                        </div>
                                        <div className="bg-red-500/5 rounded-xl p-5 border border-red-500/20">
                                            <h4 className="font-bold mb-2 flex items-center gap-2 text-red-600"><AlertTriangle className="w-4 h-4" /> Common Errors</h4>
                                            <ul className="text-sm space-y-2 text-foreground/80">
                                                <li><code className="font-bold text-red-500">401</code> - Missing or invalid API key</li>
                                                <li><code className="font-bold text-red-500">400</code> - Missing required parameters</li>
                                                <li><code className="font-bold text-red-500">404</code> - Station code not found</li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-10 bg-background/40 rounded-xl border border-border/50">
                                <Shield className="w-14 h-14 text-foreground/30 mx-auto mb-4" />
                                <h3 className="font-bold text-xl mb-2">API Key Required</h3>
                                <p className="text-sm text-foreground/70 max-w-sm mx-auto">You need an approved API key to view the integration snippets. Head over to the API Access tab to request one!</p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'admin_redirect' && (
                    <div className="glass-panel p-8 rounded-2xl h-fit max-w-2xl text-center">
                        <Shield className="w-16 h-16 text-accent mx-auto mb-6" />
                        <h2 className="text-2xl font-bold mb-4">Administrator Account</h2>
                        <p className="text-foreground/70 mb-8 max-w-md mx-auto">
                            You are logged in as a system administrator. API key requests are not required for your account. Please use the Admin Panel to manage users, themes, and system settings.
                        </p>
                        <a 
                            href="/admin" 
                            className="inline-flex items-center gap-2 bg-accent hover:bg-accent/90 text-white font-bold py-3 px-8 rounded-xl transition-all shadow-lg hover:shadow-accent/25 active:scale-95"
                        >
                            Go to Admin Panel
                        </a>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div className="glass-panel p-8 rounded-2xl h-fit max-w-4xl mx-auto">
                        <div className="flex items-center gap-3 mb-8 pb-4 border-b border-border/40">
                            <History className="text-primary w-6 h-6" />
                            <h2 className="text-xl font-bold">API Request History</h2>
                            <div className="ml-auto text-sm text-foreground/60 flex items-center gap-2">
                                <Activity className="w-4 h-4" /> Weekly Usage: <span className="font-bold text-foreground">{weekUsage} / {rateLimit}</span>
                            </div>
                        </div>

                        {history.length === 0 ? (
                            <div className="text-center py-12 text-foreground/50">
                                <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
                                <p>You have no API key request history.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {history.slice((historyPage - 1) * historyPerPage, historyPage * historyPerPage).map(req => {
                                    const date = new Date(req.$createdAt).toLocaleDateString();
                                    const time = new Date(req.$createdAt).toLocaleTimeString();
                                    
                                    let usecaseText = req.usecase;
                                    try {
                                        const parsed = JSON.parse(req.usecase);
                                        if (parsed.text) usecaseText = parsed.text;
                                    } catch(e) {}

                                    return (
                                        <div key={req.$id} className="bg-card border border-border/50 rounded-xl p-4 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                                            <div>
                                                <div className="font-bold text-foreground flex items-center gap-2">
                                                    Request Date: <span className="font-normal text-foreground/80">{date} {time}</span>
                                                </div>
                                                <div className="text-sm text-foreground/60 mt-1 line-clamp-1">{usecaseText}</div>
                                            </div>
                                            <div className="flex items-center gap-4 w-full sm:w-auto shrink-0">
                                                <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${req.status === 'approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : req.status === 'rejected' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'}`}>
                                                    {req.status}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}

                                {history.length > historyPerPage && (
                                    <div className="flex justify-between items-center mt-6 pt-4 border-t border-border/40">
                                        <button 
                                            disabled={historyPage === 1}
                                            onClick={() => setHistoryPage(p => p - 1)}
                                            className="p-2 rounded-lg bg-muted text-foreground/70 hover:bg-muted/80 disabled:opacity-50 transition-colors flex items-center gap-1 text-sm font-medium"
                                        >
                                            <ChevronLeft className="w-4 h-4" /> Prev
                                        </button>
                                        <span className="text-sm font-medium text-foreground/60">Page {historyPage} of {Math.ceil(history.length / historyPerPage)}</span>
                                        <button 
                                            disabled={historyPage >= Math.ceil(history.length / historyPerPage)}
                                            onClick={() => setHistoryPage(p => p + 1)}
                                            className="p-2 rounded-lg bg-muted text-foreground/70 hover:bg-muted/80 disabled:opacity-50 transition-colors flex items-center gap-1 text-sm font-medium"
                                        >
                                            Next <ChevronRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>

            <AlertModal 
                isOpen={modalConfig.isOpen}
                title={modalConfig.title}
                message={modalConfig.message}
                type={modalConfig.type}
                onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
            />

            <UsernameModal 
                isOpen={showUsernameModal} 
                user={user} 
                onSave={(newUsername) => {
                    setUsername(newUsername);
                    setShowUsernameModal(false);
                }} 
            />
        </div>
    );
};

export default Dashboard;
