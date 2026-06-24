import React from 'react';
import { X, Activity, CheckCircle, AlertTriangle, Clock, MapPin, MessageSquare, Shield } from 'lucide-react';

const UserDetailModal = ({ isOpen, onClose, user, history }) => {
    if (!isOpen || !user) return null;

    // Calculate metrics
    const totalRequests = history.length;
    const approved = history.filter(h => h.status === 'approved').length;
    const rejected = history.filter(h => h.status === 'rejected').length;
    const pending = history.filter(h => h.status === 'pending').length;

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const recentRequests = history.filter(h => new Date(h.$createdAt) >= sevenDaysAgo).length;

    return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 sm:p-6 bg-background/80 backdrop-blur-sm">
            <div className="bg-card w-full max-w-4xl max-h-[90vh] rounded-3xl border border-border shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-6 border-b border-border/50 flex justify-between items-start bg-muted/20">
                    <div className="flex gap-4 items-center">
                        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 shrink-0">
                            <span className="text-2xl font-bold text-primary uppercase">
                                {(user.name || user.email || 'U').charAt(0)}
                            </span>
                        </div>
                        <div>
                            <div className="flex items-center gap-3">
                                <h2 className="text-2xl font-bold">{user.name || 'Developer'}</h2>
                                {user.username && (
                                    <span className="bg-primary/10 text-primary text-xs font-bold px-2.5 py-1 rounded-md tracking-wide">
                                        @{user.username}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-4 mt-1 text-sm text-foreground/70">
                                <span>{user.email}</span>
                                <span className="font-mono text-xs opacity-60 bg-foreground/5 px-2 py-0.5 rounded">ID: {user.userId}</span>
                            </div>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 rounded-xl hover:bg-muted text-foreground/50 hover:text-foreground transition-colors">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="overflow-y-auto flex-1 p-6 space-y-8">
                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        <div className="bg-background border border-border/50 rounded-2xl p-4 shadow-sm">
                            <div className="flex items-center gap-2 text-foreground/60 mb-2">
                                <Activity className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Total Requests</span>
                            </div>
                            <div className="text-3xl font-black">{totalRequests}</div>
                        </div>
                        <div className="bg-green-500/5 border border-green-500/20 rounded-2xl p-4 shadow-sm">
                            <div className="flex items-center gap-2 text-green-600 mb-2">
                                <CheckCircle className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Approved</span>
                            </div>
                            <div className="text-3xl font-black text-green-600">{approved}</div>
                        </div>
                        <div className="bg-red-500/5 border border-red-500/20 rounded-2xl p-4 shadow-sm">
                            <div className="flex items-center gap-2 text-red-600 mb-2">
                                <AlertTriangle className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Rejected</span>
                            </div>
                            <div className="text-3xl font-black text-red-600">{rejected}</div>
                        </div>
                        <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-4 shadow-sm">
                            <div className="flex items-center gap-2 text-blue-600 mb-2">
                                <Clock className="w-4 h-4" />
                                <span className="text-xs font-bold uppercase tracking-wider">Last 7 Days</span>
                            </div>
                            <div className="flex items-end gap-2">
                                <div className="text-3xl font-black text-blue-600">{recentRequests}</div>
                                <div className="text-sm font-semibold text-blue-600/70 mb-1">/ {user.limit || 4} Limit</div>
                            </div>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div>
                        <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <HistoryIcon className="w-5 h-5 text-primary" /> Request Timeline
                        </h3>
                        {history.length === 0 ? (
                            <div className="text-center py-10 bg-muted/20 rounded-2xl border border-dashed border-border">
                                <p className="text-foreground/50">No API requests found for this user.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {history.map((req, idx) => {
                                    let usecase = req.usecase;
                                    let location = 'Unknown Location';
                                    let adminMsg = '';
                                    try {
                                        const parsed = JSON.parse(req.usecase);
                                        if (parsed && typeof parsed === 'object') {
                                            usecase = parsed.text || req.usecase;
                                            location = parsed.location || 'Unknown Location';
                                            adminMsg = parsed.message || '';
                                        }
                                    } catch (e) {}

                                    const isApproved = req.status === 'approved';
                                    const isRejected = req.status === 'rejected';
                                    
                                    return (
                                        <div key={req.$id} className="relative pl-6 sm:pl-8 py-2">
                                            {/* Timeline Line */}
                                            {idx !== history.length - 1 && (
                                                <div className="absolute left-2.5 sm:left-3.5 top-8 bottom-0 w-px bg-border/50"></div>
                                            )}
                                            {/* Timeline Node */}
                                            <div className={`absolute left-0 sm:left-1 top-4 w-5 h-5 rounded-full border-4 border-card flex items-center justify-center ${isApproved ? 'bg-green-500' : isRejected ? 'bg-red-500' : 'bg-yellow-500'}`}></div>

                                            <div className={`bg-background border rounded-2xl p-5 shadow-sm transition-all hover:shadow-md ${isApproved ? 'border-green-500/20' : isRejected ? 'border-red-500/20' : 'border-yellow-500/20'}`}>
                                                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <span className={`text-xs font-bold px-2.5 py-1 rounded-md uppercase tracking-wider ${isApproved ? 'bg-green-500/10 text-green-600' : isRejected ? 'bg-red-500/10 text-red-600' : 'bg-yellow-500/10 text-yellow-600'}`}>
                                                            {req.status}
                                                        </span>
                                                        <span className="text-xs font-semibold text-foreground/50 flex items-center gap-1">
                                                            <Clock className="w-3.5 h-3.5" />
                                                            {new Date(req.$createdAt).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    {location && location !== 'Unknown Location' && (
                                                        <span className="text-xs font-semibold text-foreground/50 flex items-center gap-1 bg-muted/50 px-2 py-1 rounded-md">
                                                            <MapPin className="w-3.5 h-3.5" />
                                                            {location}
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="bg-muted/30 p-3.5 rounded-xl border border-border/40 text-sm text-foreground/90 leading-relaxed mb-3">
                                                    <span className="font-semibold text-foreground/60 block mb-1 text-xs uppercase tracking-wider">Provided Usecase</span>
                                                    {usecase}
                                                </div>

                                                {adminMsg && (
                                                    <div className={`p-3.5 rounded-xl text-sm leading-relaxed flex gap-3 ${isApproved ? 'bg-green-500/5 border border-green-500/10 text-green-700 dark:text-green-400' : 'bg-red-500/5 border border-red-500/10 text-red-700 dark:text-red-400'}`}>
                                                        <Shield className="w-5 h-5 shrink-0 mt-0.5 opacity-70" />
                                                        <div>
                                                            <span className="font-semibold block mb-0.5 text-xs uppercase tracking-wider opacity-70">Admin Feedback</span>
                                                            {adminMsg}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// Helper component for the icon
const HistoryIcon = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l4 2" />
    </svg>
);

export default UserDetailModal;
