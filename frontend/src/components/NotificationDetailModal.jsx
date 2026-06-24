import React from 'react';
import { X, Calendar, User, Info, CheckCircle2, AlertCircle } from 'lucide-react';

const NotificationDetailModal = ({ isOpen, onClose, notification }) => {
    if (!isOpen || !notification) return null;

    const { title, message, type } = notification.data;
    const createdAt = new Date(notification.$createdAt).toLocaleString();
    const sender = 'System Administrator';

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <div className="bg-card w-full max-w-md rounded-2xl border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-full ${type === 'error' ? 'bg-red-500/10 text-red-500' : type === 'success' ? 'bg-green-500/10 text-green-500' : 'bg-blue-500/10 text-blue-500'}`}>
                                {type === 'error' ? <AlertCircle className="w-5 h-5" /> : type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <Info className="w-5 h-5" />}
                            </div>
                            <h3 className="text-xl font-bold">{title}</h3>
                        </div>
                        <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted text-foreground/50 hover:text-foreground transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="bg-muted/50 rounded-xl p-4 mb-4 space-y-3 text-sm">
                        <div className="flex items-center gap-2 text-foreground/80">
                            <User className="w-4 h-4 opacity-70" />
                            <span className="font-semibold">From:</span> {sender}
                        </div>
                        <div className="flex items-center gap-2 text-foreground/80">
                            <Calendar className="w-4 h-4 opacity-70" />
                            <span className="font-semibold">Received:</span> {createdAt}
                        </div>
                    </div>

                    <div className="bg-background border border-border/50 rounded-xl p-5 text-sm leading-relaxed text-foreground/90 shadow-inner">
                        {message}
                    </div>
                </div>
                <div className="bg-muted/30 p-4 border-t border-border/50 flex justify-end">
                    <button onClick={onClose} className="px-6 py-2 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 transition-colors shadow-md active:scale-95">
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default NotificationDetailModal;
