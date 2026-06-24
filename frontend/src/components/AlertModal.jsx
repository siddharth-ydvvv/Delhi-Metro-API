import React from 'react';
import { X, Info, AlertCircle, CheckCircle2 } from 'lucide-react';

const AlertModal = ({ isOpen, onClose, title, message, type = 'info' }) => {
    if (!isOpen) return null;

    const icons = {
        info: <Info className="text-blue-500 w-6 h-6" />,
        error: <AlertCircle className="text-red-500 w-6 h-6" />,
        success: <CheckCircle2 className="text-green-500 w-6 h-6" />
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <div className="bg-card w-full max-w-sm rounded-2xl border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="p-6 text-center">
                    <div className="flex justify-center mb-4">
                        <div className={`p-3 rounded-full ${type === 'error' ? 'bg-red-500/10' : type === 'success' ? 'bg-green-500/10' : 'bg-blue-500/10'}`}>
                            {icons[type]}
                        </div>
                    </div>
                    <h3 className="text-xl font-bold mb-2">{title}</h3>
                    <p className="text-foreground/70 text-sm mb-6">{message}</p>
                    <button 
                        onClick={onClose}
                        className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-2.5 rounded-xl transition-all shadow-md active:scale-95"
                    >
                        Okay
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AlertModal;
