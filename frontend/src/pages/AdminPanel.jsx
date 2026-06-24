import React, { useState, useEffect } from 'react';
import { databases, useTheme } from '../context/ThemeContext';
import { CONFIG } from '../config';
import { ID, Query } from 'appwrite';
import { Shield, Users, Palette, Settings, Bell, ZapOff, Zap, Key, Search } from 'lucide-react';
import ActionModal from '../components/ActionModal';
import AlertModal from '../components/AlertModal';
import UserDetailModal from '../components/UserDetailModal';
import { useNotifications } from '../context/NotificationContext';

const AdminPanel = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('requests');
    const { globalConfig, loadGlobalTheme } = useTheme();

    const [formConfig, setFormConfig] = useState(globalConfig);
    const [modalConfig, setModalConfig] = useState({ isOpen: false, reqData: null, type: '' });
    const [alertConfig, setAlertConfig] = useState({ isOpen: false, title: '', message: '', type: 'info' });
    const [detailModalConfig, setDetailModalConfig] = useState({ isOpen: false, user: null, history: [] });
    const { sendNotification } = useNotifications();

    const [allUsers, setAllUsers] = useState([]);
    const [globalLimit, setGlobalLimit] = useState(4);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        fetchRequests();
    }, []);

    useEffect(() => {
        setFormConfig(globalConfig);
    }, [globalConfig]);

    const fetchRequests = async () => {
        try {
            // Fetch pending requests
            const response = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.equal('status', 'pending'), Query.orderDesc('$createdAt')]
            );
            setRequests(response.documents);

            // Fetch all users from all documents
            const allDocs = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.limit(100)]
            );

            let gLimit = 4;
            const usersMap = new Map();
            allDocs.documents.forEach(doc => {
                if (doc.status === 'global_config') {
                    try {
                        const d = JSON.parse(doc.usecase);
                        if (d.defaultLimit) gLimit = d.defaultLimit;
                    } catch(e) {}
                } else if (doc.userId && doc.userId !== 'global_theme' && doc.userId !== 'global_config') {
                    if (!usersMap.has(doc.userId)) {
                        usersMap.set(doc.userId, { userId: doc.userId, email: doc.email, name: 'Developer', limit: null, decreaseReason: '', username: null });
                    }
                    if (doc.status === 'profile') {
                        try {
                            const d = JSON.parse(doc.usecase);
                            usersMap.set(doc.userId, { ...usersMap.get(doc.userId), limit: d.limit, decreaseReason: d.decreaseReason, username: doc.apiKey });
                        } catch(e) {}
                    }
                    if (doc.status === 'pending' || doc.status === 'approved' || doc.status === 'rejected') {
                        try {
                            const d = JSON.parse(doc.usecase);
                            if (d.name) usersMap.set(doc.userId, { ...usersMap.get(doc.userId), name: d.name });
                        } catch(e) {}
                    }
                }
            });
            setGlobalLimit(gLimit);
            setAllUsers(Array.from(usersMap.values()));

        } catch (e) {
            console.error('Failed to load admin data', e);
        } finally {
            setLoading(false);
        }
    };

    const handleActionOpen = (req, action) => {
        let parsedUsecase = { text: req.usecase, name: 'Developer' };
        try {
            const parsed = JSON.parse(req.usecase);
            if (parsed && typeof parsed === 'object') {
                parsedUsecase = { ...parsedUsecase, ...parsed };
            }
        } catch (e) {}
        
        setModalConfig({
            isOpen: true,
            type: action,
            reqData: { ...req, usecase: parsedUsecase.text, name: parsedUsecase.name }
        });
    };

    const handleViewDetails = async (u) => {
        try {
            const response = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [
                    Query.equal('userId', u.userId),
                    Query.orderDesc('$createdAt')
                ]
            );
            
            const history = response.documents.filter(d => ['pending', 'approved', 'rejected'].includes(d.status));
            
            setDetailModalConfig({
                isOpen: true,
                user: u,
                history: history
            });
        } catch (e) {
            setAlertConfig({ isOpen: true, title: 'Error', message: 'Failed to load user history: ' + e.message, type: 'error' });
        }
    };

    const handleActionSubmit = async (msg, customLimit) => {
        const { reqData, type } = modalConfig;
        const action = type; // 'approved', 'rejected', or 'decrease_limit'
        const req = reqData;
        setModalConfig({ ...modalConfig, isOpen: false });

        try {

            let parsedUsecase = { text: req.usecase, location: 'Unknown Location', message: '' };
            try {
                const parsed = JSON.parse(req.usecase);
                if (parsed && typeof parsed === 'object') {
                    parsedUsecase = { ...parsedUsecase, ...parsed };
                }
            } catch (e) {}

            parsedUsecase.message = msg;

            if (action === 'decrease_limit' || action === 'increase_limit') {
                // We are updating a user profile
                let profileDocId = null;
                try {
                    const existingProfile = await databases.listDocuments(
                        CONFIG.APPWRITE_DATABASE_ID,
                        CONFIG.APPWRITE_COLLECTION_ID,
                        [Query.equal('status', 'profile'), Query.equal('userId', req.userId), Query.limit(1)]
                    );
                    if (existingProfile.total > 0) profileDocId = existingProfile.documents[0].$id;
                } catch(e) {}

                const newLimit = customLimit ?? req.newLimit;
                const profileData = {
                    userId: req.userId,
                    email: req.email,
                    status: 'profile',
                    usecase: JSON.stringify({ limit: newLimit, decreaseReason: msg }),
                    apiKey: req.username || null
                };

                if (!profileDocId) {
                    await databases.createDocument(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, ID.unique(), profileData);
                } else {
                    await databases.updateDocument(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, profileDocId, profileData);
                }

                setAllUsers(allUsers.map(u => u.userId === req.userId ? { ...u, limit: newLimit, decreaseReason: msg } : u));
                const notifTitle = action === 'increase_limit' ? 'API Limit Increased' : 'API Limit Decreased';
                const notifType = action === 'increase_limit' ? 'success' : 'error';
                sendNotification(req.userId, req.email, notifTitle, `Your weekly API limit has been ${action === 'increase_limit' ? 'increased' : 'decreased'} to ${newLimit}. Reason: ${msg}`, notifType);
                return;
            }

            if (action === 'assign_key') {
                const data = {
                    userId: req.userId,
                    email: req.email,
                    status: 'approved',
                    usecase: JSON.stringify({ text: 'Manually Assigned API Key', location: 'Admin Console', message: msg, name: req.name }),
                    apiKey: 'mr_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
                };
                await databases.createDocument(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, ID.unique(), data);
                sendNotification(req.userId, req.email, 'API Key Assigned', msg || 'An API key has been manually assigned to your account.', 'success');
                setAlertConfig({ isOpen: true, title: 'Key Assigned', message: 'API Key successfully assigned to ' + req.email, type: 'success' });
                return;
            }

            // Normal API Request Actions (approve/reject)
            const data = { 
                status: action,
                usecase: JSON.stringify(parsedUsecase)
            };
            
            if (action === 'approved') {
                data.apiKey = 'mr_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
            }
            await databases.updateDocument(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                req.$id,
                data
            );
            setRequests(requests.filter(r => r.$id !== req.$id));

            // Send notification
            if (action === 'approved') {
                sendNotification(req.userId, req.email, 'API Key Approved', msg || 'Your API key request has been approved!', 'success');
            } else if (action === 'rejected') {
                sendNotification(req.userId, req.email, 'API Key Rejected', msg || 'Your API key request was rejected.', 'error');
            }
            
        } catch (e) {
            setAlertConfig({ isOpen: true, title: 'Action Failed', message: 'Failed to process action: ' + e.message, type: 'error' });
        }
    };

    const handleSaveGlobalLimit = async () => {
        try {
            let docId = ID.unique();
            const res = await databases.listDocuments(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, [Query.equal('status', 'global_config'), Query.limit(1)]);
            if (res.total > 0) docId = res.documents[0].$id;

            const data = {
                userId: 'global_config',
                email: 'admin@system',
                status: 'global_config',
                usecase: JSON.stringify({ defaultLimit: globalLimit }),
                apiKey: null
            };

            if (res.total > 0) {
                await databases.updateDocument(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, docId, data);
            } else {
                await databases.createDocument(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, docId, data);
            }
            setAlertConfig({ isOpen: true, title: 'Success', message: 'Global limit updated successfully!', type: 'success' });
        } catch(e) {
            setAlertConfig({ isOpen: true, title: 'Update Failed', message: 'Failed to update limit: ' + e.message, type: 'error' });
        }
    };

    const handleThemeSave = async () => {
        try {
            const response = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.equal('userId', 'global_theme')]
            );
            
            const data = {
                userId: 'global_theme',
                email: 'admin@theme.local',
                status: 'theme',
                usecase: JSON.stringify(formConfig),
                apiKey: null
            };

            if (response.total > 0) {
                await databases.updateDocument(
                    CONFIG.APPWRITE_DATABASE_ID,
                    CONFIG.APPWRITE_COLLECTION_ID,
                    response.documents[0].$id,
                    data
                );
            } else {
                await databases.createDocument(
                    CONFIG.APPWRITE_DATABASE_ID,
                    CONFIG.APPWRITE_COLLECTION_ID,
                    ID.unique(),
                    data
                );
            }
            await loadGlobalTheme();
            setAlertConfig({ isOpen: true, title: 'Success', message: 'Theme updated globally!', type: 'success' });
        } catch (e) {
            setAlertConfig({ isOpen: true, title: 'Update Failed', message: 'Failed to save theme: ' + e.message, type: 'error' });
        }
    };

    const presetColors = [
        { name: 'Emerald', hex: '#16A34A' },
        { name: 'Ocean', hex: '#3B82F6' },
        { name: 'Violet', hex: '#8B5CF6' },
        { name: 'Rose', hex: '#F43F5E' },
        { name: 'Amber', hex: '#F59E0B' }
    ];

    return (
        <div className="max-w-4xl mx-auto px-4 py-12">
            <div className="flex items-center gap-3 mb-2">
                <Shield className="text-primary w-8 h-8" />
                <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            </div>
            <p className="text-foreground/60 mb-8">Manage API requests and Portal Theme constraints.</p>

            <div className="flex gap-4 mb-6 border-b border-border">
                <button 
                    onClick={() => setActiveTab('requests')}
                    className={`pb-3 px-2 font-medium flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'requests' ? 'border-primary text-primary' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
                >
                    <Users className="w-4 h-4" /> Pending Requests
                    {requests.length > 0 && <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full">{requests.length}</span>}
                </button>
                <button 
                    onClick={() => setActiveTab('users')}
                    className={`pb-3 px-2 font-medium flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'users' ? 'border-primary text-primary' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
                >
                    <Settings className="w-4 h-4" /> Users & Limits
                </button>
                <button 
                    onClick={() => setActiveTab('theme')}
                    className={`pb-3 px-2 font-medium flex items-center gap-2 border-b-2 transition-colors ${activeTab === 'theme' ? 'border-primary text-primary' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
                >
                    <Palette className="w-4 h-4" /> Global Theme
                </button>
            </div>

            {activeTab === 'requests' && (
                <div className="space-y-4">
                    {loading ? (
                        <div className="text-center py-10 text-foreground/60">Loading requests...</div>
                    ) : requests.length === 0 ? (
                        <div className="text-center py-12 glass rounded-xl">
                            <h3 className="text-lg font-medium">No Pending Requests 🎉</h3>
                            <p className="text-foreground/60 text-sm mt-1">You're all caught up!</p>
                        </div>
                    ) : (
                        requests.map(req => {
                            let usecaseText = req.usecase;
                            let locationStr = null;
                            try {
                                const parsed = JSON.parse(req.usecase);
                                if (parsed && typeof parsed === 'object') {
                                    usecaseText = parsed.text || req.usecase;
                                    locationStr = parsed.location;
                                }
                            } catch(e) {}

                            return (
                                <div key={req.$id} className="glass p-6 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-1">
                                            <h4 className="font-semibold text-lg">{req.email}</h4>
                                            {locationStr && <span className="bg-accent/10 text-accent text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">{locationStr}</span>}
                                        </div>
                                        <p className="text-sm text-foreground/50 mb-3">Requested on {new Date(req.$createdAt).toLocaleDateString()}</p>
                                        <p className="text-sm bg-background/50 p-3 rounded-md border border-border/50">{usecaseText}</p>
                                    </div>
                                    <div className="flex gap-2 w-full sm:w-auto">
                                        <button onClick={() => handleActionOpen(req, 'rejected')} className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium text-red-500 hover:bg-red-500/10 rounded-md transition-colors">Reject</button>
                                        <button onClick={() => handleActionOpen(req, 'approved')} className="flex-1 sm:flex-none px-4 py-2 text-sm font-medium bg-green-500 text-white hover:bg-green-600 rounded-md transition-colors">Approve</button>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            )}

            {activeTab === 'users' && (
                <div className="space-y-6">
                    <div className="glass p-6 rounded-xl flex items-center justify-between">
                        <div>
                            <h3 className="font-bold text-lg mb-1">Global Rate Limit</h3>
                            <p className="text-sm text-foreground/60">Default number of API keys a user can request per week.</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <input 
                                type="number" 
                                value={globalLimit} 
                                onChange={e => setGlobalLimit(parseInt(e.target.value) || 0)} 
                                className="w-20 bg-background border border-border rounded-lg px-3 py-2 outline-none font-bold text-center"
                            />
                            <button onClick={handleSaveGlobalLimit} className="bg-primary text-white font-bold px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors">Save</button>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-4 border-b border-border pb-4 mt-8">
                        <h3 className="font-bold text-lg">User Profiles ({allUsers.length})</h3>
                        <div className="relative w-full sm:w-64">
                            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/50" />
                            <input 
                                type="text"
                                placeholder="Search Name, Email, or @User ID"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-background border border-border rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                            />
                        </div>
                    </div>
                    <div className="space-y-4">
                        {allUsers.filter(u => 
                            (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (u.username || '').toLowerCase().includes(searchQuery.toLowerCase()) || 
                            (u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                            (u.userId || '').toLowerCase().includes(searchQuery.toLowerCase())
                        ).map(u => (
                            <div key={u.userId} className="glass p-6 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                        <h4 className="font-semibold text-lg">{u.name || 'Developer'}</h4>
                                        {u.username && <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-0.5 rounded-md">@{u.username}</span>}
                                    </div>
                                    <p className="text-sm text-foreground/70">{u.email}</p>
                                    <p className="text-xs text-foreground/40 font-mono mt-1">ID: {u.userId}</p>
                                    <div className="mt-3 text-sm flex gap-4">
                                        <span><span className="font-bold">Current Limit:</span> {u.limit !== null ? u.limit : `Global Default (${globalLimit})`}</span>
                                    </div>
                                    {u.decreaseReason && (
                                        <p className="text-sm text-foreground/60 mt-1 italic block">Last limit reason: {u.decreaseReason}</p>
                                    )}
                                </div>
                                <div className="flex flex-wrap gap-2 sm:justify-end">
                                    <button 
                                        onClick={() => handleViewDetails(u)} 
                                        className="px-3 py-1.5 text-xs font-medium text-foreground bg-muted hover:bg-muted/80 rounded-md transition-colors flex items-center gap-1.5"
                                        title="View User Details"
                                    >
                                        <Users className="w-3.5 h-3.5" /> Details
                                    </button>
                                    <button 
                                        onClick={() => handleActionOpen({ ...u, newLimit: (u.limit ?? globalLimit) - 1, usecase: JSON.stringify({text: 'Irregular usage pattern'}) }, 'decrease_limit')} 
                                        className="px-3 py-1.5 text-xs font-medium text-yellow-500 bg-yellow-500/10 hover:bg-yellow-500/20 rounded-md transition-colors flex items-center gap-1.5"
                                        title="Decrease Limit"
                                    >
                                        <ZapOff className="w-3.5 h-3.5" /> Decrease
                                    </button>
                                    <button 
                                        onClick={() => handleActionOpen({ ...u, newLimit: (u.limit ?? globalLimit) + 5, usecase: JSON.stringify({text: 'Increased app usage'}) }, 'increase_limit')} 
                                        className="px-3 py-1.5 text-xs font-medium text-blue-500 bg-blue-500/10 hover:bg-blue-500/20 rounded-md transition-colors flex items-center gap-1.5"
                                        title="Increase Limit"
                                    >
                                        <Zap className="w-3.5 h-3.5" /> Increase
                                    </button>
                                    <button 
                                        onClick={() => handleActionOpen({ ...u, usecase: JSON.stringify({text: 'Manual assignment via Admin'}) }, 'assign_key')} 
                                        className="px-3 py-1.5 text-xs font-medium text-accent bg-accent/10 hover:bg-accent/20 rounded-md transition-colors flex items-center gap-1.5"
                                        title="Assign New API Key"
                                    >
                                        <Key className="w-3.5 h-3.5" /> Assign Key
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === 'theme' && (
                <div className="glass p-8 rounded-xl max-w-2xl">
                    <h3 className="text-xl font-bold mb-6">Portal Theme Configuration</h3>
                    
                    <div className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium mb-2">Default Display Mode</label>
                            <select 
                                value={formConfig.mode || 'system'}
                                onChange={(e) => setFormConfig({...formConfig, mode: e.target.value})}
                                className="w-full bg-background border border-border rounded-lg px-4 py-2.5 outline-none"
                            >
                                <option value="dark">Dark Mode</option>
                                <option value="light">Light Mode</option>
                                <option value="system">System Default</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Primary Color Preset</label>
                            <div className="flex flex-wrap gap-3 mb-3">
                                {presetColors.map(preset => (
                                    <button
                                        key={preset.name}
                                        onClick={() => setFormConfig({...formConfig, primary: preset.hex})}
                                        className="px-3 py-1.5 rounded-md text-sm font-medium border"
                                        style={{ 
                                            borderColor: preset.hex, 
                                            color: preset.hex,
                                            backgroundColor: formConfig.primary === preset.hex ? `${preset.hex}20` : 'transparent'
                                        }}
                                    >
                                        {preset.name}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-3">
                                <input 
                                    type="color" 
                                    value={formConfig.primary || '#16A34A'}
                                    onChange={(e) => setFormConfig({...formConfig, primary: e.target.value})}
                                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                                />
                                <span className="font-mono text-sm uppercase">{formConfig.primary || '#16A34A'}</span>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">UI Border Radius</label>
                            <select 
                                value={formConfig.radius || '12px'}
                                onChange={(e) => setFormConfig({...formConfig, radius: e.target.value})}
                                className="w-full bg-background border border-border rounded-lg px-4 py-2.5 outline-none"
                            >
                                <option value="4px">Sharp (4px)</option>
                                <option value="12px">Rounded (12px)</option>
                                <option value="20px">Soft (20px)</option>
                                <option value="28px">Pill (28px)</option>
                            </select>
                        </div>

                        <div className="pt-4 border-t border-border mt-8 flex gap-3">
                            <button onClick={handleThemeSave} className="bg-primary hover:bg-primary/90 text-white font-medium px-6 py-2.5 rounded-lg transition-colors">
                                Save Global Theme
                            </button>
                            <button onClick={() => setFormConfig({ mode: 'system', primary: '#16A34A', radius: '12px' })} className="px-6 py-2.5 font-medium hover:bg-muted rounded-lg transition-colors">
                                Reset Default
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <ActionModal 
                isOpen={modalConfig.isOpen}
                type={modalConfig.type}
                reqData={modalConfig.reqData}
                onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
                onSubmit={handleActionSubmit}
            />

            <AlertModal 
                isOpen={alertConfig.isOpen}
                title={alertConfig.title}
                message={alertConfig.message}
                type={alertConfig.type}
                onClose={() => setAlertConfig({ ...alertConfig, isOpen: false })}
            />

            <UserDetailModal 
                isOpen={detailModalConfig.isOpen}
                onClose={() => setDetailModalConfig({ ...detailModalConfig, isOpen: false })}
                user={detailModalConfig.user}
                history={detailModalConfig.history}
            />
        </div>
    );
};

export default AdminPanel;
