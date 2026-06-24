import React, { useState, useEffect } from 'react';
import { X, Bot, AlertTriangle, CheckCircle, Send, ZapOff, Zap, Key } from 'lucide-react';

const ActionModal = ({ isOpen, onClose, onSubmit, type, reqData }) => {
    const [message, setMessage] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [newLimit, setNewLimit] = useState(1);

    useEffect(() => {
        if (isOpen && reqData) {
            setNewLimit(reqData.newLimit || 1);
            setMessage('');
        }
    }, [isOpen, reqData]);

    if (!isOpen || !reqData) return null;

    const isApprove = type === 'approved';
    const isLimit = type === 'decrease_limit' || type === 'increase_limit';
    const isAssign = type === 'assign_key';

    const handleGenerate = async () => {
        setIsGenerating(true);
        try {
            // Wait, we need to call the local endpoint, since frontend and backend are decoupled here we can use relative path or configured endpoint
            const res = await fetch('https://metro-routes-api.onrender.com/api/admin/generate-message', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: reqData.name || 'Developer',
                    usecase: reqData.usecase,
                    action: isApprove ? 'approve' : 'reject'
                })
            });
            const data = await res.json();
            if (data.message && !data.message.startsWith('AI Error:')) {
                setMessage(data.message);
            } else {
                setMessage('Error: ' + data.message);
            }
        } catch (e) {
            setMessage('Failed to generate AI message. Is the backend running?');
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <div className="bg-card w-full max-w-lg rounded-2xl border border-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-5 border-b border-border/50">
                    <div className="flex items-center gap-3">
                        {type === 'decrease_limit' ? <ZapOff className="text-yellow-500 w-6 h-6" /> : 
                         type === 'increase_limit' ? <Zap className="text-blue-500 w-6 h-6" /> : 
                         isAssign ? <Key className="text-accent w-6 h-6" /> : 
                         isApprove ? <CheckCircle className="text-green-500 w-6 h-6" /> : 
                         <AlertTriangle className="text-red-500 w-6 h-6" />}
                        <h2 className="text-xl font-bold">
                            {type === 'decrease_limit' ? 'Decrease API Limit' : 
                             type === 'increase_limit' ? 'Increase API Limit' : 
                             isAssign ? 'Assign API Key manually' : 
                             isApprove ? 'Approve Request' : 'Reject Request'}
                        </h2>
                    </div>
                    <button onClick={onClose} className="text-foreground/50 hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6">
                    <div className="bg-muted/50 p-4 rounded-xl mb-5 text-sm border border-border/50">
                        <span className="font-bold block mb-1">User: <span className="font-normal text-foreground/80">{reqData.name || 'Developer'} ({reqData.email})</span></span>
                        <span className="font-bold block">Usecase: <span className="font-normal text-foreground/80">{reqData.usecase}</span></span>
                    </div>

                    {isLimit && (
                        <div className="mb-4">
                            <label className="block text-sm font-semibold mb-2">New Weekly Limit</label>
                            <input 
                                type="number" 
                                min="0"
                                value={newLimit}
                                onChange={(e) => setNewLimit(parseInt(e.target.value) || 0)}
                                className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/50 outline-none"
                            />
                        </div>
                    )}

                    <label className="block text-sm font-semibold mb-2 flex justify-between items-end">
                        <span>{type === 'decrease_limit' ? 'Reason for Decrease' : type === 'increase_limit' ? 'Reason for Increase' : isApprove || isAssign ? 'Message to User' : 'Rejection Reason'}</span>
                        <button 
                            onClick={handleGenerate}
                            disabled={isGenerating}
                            className="text-xs flex items-center gap-1.5 bg-accent/10 text-accent hover:bg-accent/20 px-3 py-1.5 rounded-lg transition-colors font-bold disabled:opacity-50"
                        >
                            <Bot className="w-3.5 h-3.5" />
                            {isGenerating ? 'Drafting...' : 'Draft with AI'}
                        </button>
                    </label>
                    <textarea 
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={type === 'decrease_limit' ? "e.g. Your usage pattern indicates irregular activity." : type === 'increase_limit' ? "e.g. Granted extra quota for your app." : isApprove || isAssign ? "e.g. Welcome aboard! Here is your API key." : "e.g. Please provide more details about your application."}
                        className="w-full bg-background border border-border rounded-xl p-4 min-h-[100px] text-sm focus:ring-2 focus:ring-primary/50 outline-none resize-none mb-4"
                    />

                    {type === 'rejected' && (
                        <div className="flex flex-wrap gap-2 mb-2">
                            <button onClick={() => setMessage("Your use case description is too vague. Please resubmit with more details.")} className="text-xs bg-muted hover:bg-border px-3 py-1.5 rounded-full transition-colors">Vague Use Case</button>
                            <button onClick={() => setMessage("This API is intended for transit applications. Your request does not align with our terms.")} className="text-xs bg-muted hover:bg-border px-3 py-1.5 rounded-full transition-colors">Invalid Use Case</button>
                        </div>
                    )}

                    {type === 'decrease_limit' && (
                        <div className="flex flex-wrap gap-2 mb-2">
                            <button onClick={() => setMessage("Irregular usage pattern detected.")} className="text-xs bg-muted hover:bg-border px-3 py-1.5 rounded-full transition-colors">Irregular Usage</button>
                            <button onClick={() => setMessage("Abusive rate of API calls.")} className="text-xs bg-muted hover:bg-border px-3 py-1.5 rounded-full transition-colors">Abusive Rate</button>
                        </div>
                    )}
                    
                    {type === 'increase_limit' && (
                        <div className="flex flex-wrap gap-2 mb-2">
                            <button onClick={() => setMessage("Increased limit as requested for scaling your application.")} className="text-xs bg-muted hover:bg-border px-3 py-1.5 rounded-full transition-colors">App Scaling</button>
                            <button onClick={() => setMessage("Granted extra quota for high traffic volume.")} className="text-xs bg-muted hover:bg-border px-3 py-1.5 rounded-full transition-colors">High Traffic</button>
                        </div>
                    )}
                </div>

                <div className="bg-muted/30 p-4 border-t border-border/50 flex justify-end gap-3">
                    <button onClick={onClose} className="px-5 py-2.5 rounded-xl font-medium text-sm hover:bg-muted transition-colors">Cancel</button>
                    <button 
                        onClick={() => onSubmit(message, newLimit)}
                        className={`px-6 py-2.5 rounded-xl font-bold text-sm text-white flex items-center gap-2 transition-transform active:scale-95 ${
                            type === 'decrease_limit' ? 'bg-yellow-500 hover:bg-yellow-600 shadow-yellow-500/20' : 
                            type === 'increase_limit' ? 'bg-blue-500 hover:bg-blue-600 shadow-blue-500/20' : 
                            isAssign ? 'bg-accent hover:bg-accent/90 shadow-accent/20' :
                            isApprove ? 'bg-green-500 hover:bg-green-600 shadow-lg shadow-green-500/20' : 
                            'bg-red-500 hover:bg-red-600 shadow-lg shadow-red-500/20'
                        }`}
                    >
                        <Send className="w-4 h-4" />
                        {type === 'decrease_limit' ? 'Confirm Decrease' : type === 'increase_limit' ? 'Confirm Increase' : isAssign ? 'Confirm Assignment' : isApprove ? 'Confirm Approval' : 'Confirm Rejection'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ActionModal;
