import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Train, Sun, Moon, LogOut, Bell, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { Client, Avatars } from 'appwrite';
import { CONFIG } from '../config';
import { useNotifications } from '../context/NotificationContext';
import NotificationDetailModal from './NotificationDetailModal';

const client = new Client()
    .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
    .setProject(CONFIG.APPWRITE_PROJECT_ID);
const avatars = new Avatars(client);

const Navbar = () => {
    const { user, isAdmin, login, logout } = useAuth();
    const { themeMode, toggleTheme } = useTheme();
    const { notifications, unreadCount, markAsRead } = useNotifications();
    const location = useLocation();
    const [showNotifications, setShowNotifications] = useState(false);
    const [selectedNotification, setSelectedNotification] = useState(null);
    const notificationRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setShowNotifications(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const avatarUrl = user?.name ? avatars.getInitials(user.name, 100, 100).toString() : '';

    return (
        <nav className="sticky top-0 z-50 glass-panel border-b border-border/40 w-full transition-all duration-300">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                    <div className="bg-primary/10 p-2 rounded-xl">
                        <Train className="text-primary w-5 h-5" />
                    </div>
                    <span className="font-bold text-xl tracking-tight">Metro<span className="text-primary">Routes</span></span>
                    {isAdmin && <span className="bg-accent/10 border border-accent/20 text-accent text-[10px] px-2 py-0.5 rounded-full font-bold ml-2 uppercase tracking-wider">Admin</span>}
                </Link>

                <div className="flex items-center gap-6">
                    <div className="hidden md:flex gap-6 font-semibold text-sm text-foreground/70">
                        <Link to="/" className={`${location.pathname === '/' ? 'text-primary drop-shadow-sm' : 'hover:text-foreground hover:drop-shadow-sm'} transition-all`}>Home</Link>
                        {isAdmin && <Link to="/explorer" className={`${location.pathname === '/explorer' ? 'text-primary drop-shadow-sm' : 'hover:text-foreground hover:drop-shadow-sm'} transition-all`}>Explorer</Link>}
                        <Link to="/docs" className={`${location.pathname === '/docs' ? 'text-primary drop-shadow-sm' : 'hover:text-foreground hover:drop-shadow-sm'} transition-all`}>Docs</Link>
                        {user && <Link to="/dashboard" className={`${location.pathname === '/dashboard' ? 'text-primary drop-shadow-sm' : 'hover:text-foreground hover:drop-shadow-sm'} transition-all`}>Dashboard</Link>}
                        {isAdmin && <Link to="/admin" className={`${location.pathname === '/admin' ? 'text-accent drop-shadow-sm' : 'hover:text-foreground hover:drop-shadow-sm'} transition-all`}>Admin</Link>}
                    </div>

                    <div className="flex items-center gap-4 pl-4 border-l border-border/50">
                        <button 
                            onClick={toggleTheme}
                            title="Toggle theme"
                            className="inline-flex items-center justify-center rounded-xl bg-background/50 hover:bg-muted text-foreground transition-all p-2 ring-1 ring-border/50 shadow-sm"
                        >
                            {themeMode === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                        </button>
                        
                        {user ? (
                            <div className="flex items-center gap-3">
                                <div className="relative" ref={notificationRef}>
                                    <button 
                                        onClick={() => setShowNotifications(!showNotifications)}
                                        className="relative inline-flex items-center justify-center rounded-xl bg-background/50 hover:bg-muted text-foreground transition-all p-2 ring-1 ring-border/50 shadow-sm"
                                    >
                                        <Bell className="w-4 h-4" />
                                        {unreadCount > 0 && (
                                            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                                                {unreadCount}
                                            </span>
                                        )}
                                    </button>

                                    {showNotifications && (
                                        <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-card border border-border rounded-2xl shadow-2xl z-50 p-2">
                                            <div className="p-2 border-b border-border/50 font-bold flex justify-between items-center text-sm">
                                                Notifications
                                            </div>
                                            <div className="flex flex-col gap-1 mt-2">
                                                {notifications.length === 0 ? (
                                                    <div className="text-center p-4 text-foreground/50 text-sm">No new notifications</div>
                                                ) : (
                                                    notifications.map(n => (
                                                        <div key={n.$id} onClick={() => { 
                                                            if(!n.data.read) markAsRead(n.$id, n.data); 
                                                            setSelectedNotification(n);
                                                            setShowNotifications(false);
                                                        }} className={`p-3 rounded-xl flex gap-3 text-sm cursor-pointer transition-colors ${n.data.read ? 'opacity-60 hover:bg-muted' : 'bg-primary/5 hover:bg-primary/10'}`}>
                                                            <div className="mt-0.5">
                                                                {n.data.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-green-500" /> : n.data.type === 'error' ? <AlertCircle className="w-4 h-4 text-red-500" /> : <Info className="w-4 h-4 text-blue-500" />}
                                                            </div>
                                                            <div>
                                                                <div className="font-bold flex items-center gap-2">
                                                                    {n.data.title}
                                                                    {!n.data.read && <span className="w-1.5 h-1.5 rounded-full bg-primary inline-block"></span>}
                                                                </div>
                                                                <div className="text-xs text-foreground/70 mt-0.5">{n.data.message}</div>
                                                            </div>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 bg-muted/30 pl-1 pr-3 py-1 rounded-full border border-border/40 shadow-sm">
                                {avatarUrl ? (
                                    <img src={avatarUrl} alt="Avatar" className="w-7 h-7 rounded-full shadow-sm ring-1 ring-border" />
                                ) : (
                                    <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold ring-1 ring-border text-primary">U</div>
                                )}
                                <span className="text-sm font-semibold hidden sm:block truncate max-w-[100px] text-foreground/90">
                                    {user.name?.split(' ')[0] || 'User'}
                                </span>
                                <button 
                                    onClick={logout}
                                    title="Log out"
                                    className="text-foreground/50 hover:text-red-500 ml-1 transition-colors"
                                >
                                    <LogOut className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                        ) : (
                            <button 
                                onClick={login}
                                className="bg-primary hover:bg-primary/90 text-white text-sm font-bold px-5 py-2 rounded-xl transition-all shadow-md shadow-primary/20 active:scale-95"
                            >
                                Sign In
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <NotificationDetailModal 
                isOpen={!!selectedNotification} 
                notification={selectedNotification} 
                onClose={() => setSelectedNotification(null)} 
            />
        </nav>
    );
};

export default Navbar;
