import React, { useState, useEffect } from 'react';
import { databases, useTheme } from '../context/ThemeContext';
import { CONFIG } from '../config';
import { ID, Query } from 'appwrite';
import { Shield, Users, Palette } from 'lucide-react';
import ActionModal from '../components/ActionModal';

const AdminPanel = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('requests');
    const { globalConfig, loadGlobalTheme } = useTheme();

    const [formConfig, setFormConfig] = useState(globalConfig);
    const [modalConfig, setModalConfig] = useState({ isOpen: false, reqData: null, type: '' });

    useEffect(() => {
        fetchRequests();
    }, []);

    useEffect(() => {
        setFormConfig(globalConfig);
    }, [globalConfig]);

    const fetchRequests = async () => {
        try {
            const response = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.equal('status', 'pending'), Query.orderDesc('$createdAt')]
            );
            setRequests(response.documents);
        } catch (e) {
            console.error('Failed to load requests', e);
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

    const handleActionSubmit = async (msg) => {
        const { reqData, type } = modalConfig;
        const action = type;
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
        } catch (e) {
            alert('Failed to update request');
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
            alert('Theme updated globally!');
        } catch (e) {
            alert('Failed to save theme: ' + e.message);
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
        </div>
    );
};

export default AdminPanel;
