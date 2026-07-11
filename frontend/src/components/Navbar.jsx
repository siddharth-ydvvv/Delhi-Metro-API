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

    const isHome = location.pathname === '/';

    return (
        <nav className={`sticky top-0 z-50 w-full transition-all duration-300 ${isHome ? 'bg-background/80 backdrop-blur-xl border-b border-foreground/5' : 'glass-panel border-b border-border/40'}`}>
            <div className="max-w-7xl mx-auto px-8 py-5 flex items-center justify-between">
                {/* Logo */}
                <Link to="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
                    <div className="bg-primary/10 p-2 rounded-xl">
                        <Train className="text-primary w-5 h-5" />
                    </div>
                    <span className="font-display text-3xl tracking-tight text-foreground">
                        Metro<span className="text-primary">Routes</span>
                    </span>
                    {isAdmin && <span className="bg-accent/10 border border-accent/20 text-accent text-[10px] px-2 py-0.5 rounded-full font-bold ml-1 uppercase tracking-wider font-body">Admin</span>}
                </Link>

                {/* Navigation + Actions */}
                <div className="flex items-center gap-8">
                    {/* Menu Items */}
                    <div className="hidden md:flex gap-6 font-body text-sm">
                        <Link
                            to="/"
                            className={`transition-colors ${location.pathname === '/' ? 'text-foreground font-semibold' : 'text-foreground/50 hover:text-foreground'}`}
                        >
                            Home
                        </Link>
                        {isAdmin && (
                            <Link
                                to="/explorer"
                                className={`transition-colors ${location.pathname === '/explorer' ? 'text-foreground font-semibold' : 'text-foreground/50 hover:text-foreground'}`}
                            >
                                Explorer
                            </Link>
                        )}
                        <Link
                            to="/docs"
                            className={`transition-colors ${location.pathname === '/docs' ? 'text-foreground font-semibold' : 'text-foreground/50 hover:text-foreground'}`}
                        >
                            Docs
                        </Link>
                        {user && (
                            <Link
                                to="/dashboard"
                                className={`transition-colors ${location.pathname === '/dashboard' ? 'text-foreground font-semibold' : 'text-foreground/50 hover:text-foreground'}`}
                            >
                                Dashboard
                            </Link>
                        )}
                        {isAdmin && (
                            <Link
                                to="/admin"
                                className={`transition-colors ${location.pathname === '/admin' ? 'text-foreground font-semibold' : 'text-foreground/50 hover:text-foreground'}`}
                            >
                                Admin
                            </Link>
                        )}
                    </div>

                    {/* Divider + Actions */}
                    <div className="flex items-center gap-4 pl-6 border-l border-foreground/10">
                        {/* Theme Toggle */}
                        <button 
                            onClick={toggleTheme}
                            title="Toggle theme"
                            className="inline-flex items-center justify-center rounded-full bg-foreground/5 hover:bg-foreground/10 text-foreground/70 transition-all p-2.5 cursor-pointer"
                        >
                            {themeMode === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                        </button>
                        
                        {user ? (
                            <div className="flex items-center gap-3">
                                {/* Notifications */}
                                <div className="relative" ref={notificationRef}>
                                    <button 
                                        onClick={() => setShowNotifications(!showNotifications)}
                                        className="relative inline-flex items-center justify-center rounded-full bg-foreground/5 hover:bg-foreground/10 text-foreground/70 transition-all p-2.5 cursor-pointer"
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
                                            <div className="p-2 border-b border-border/50 font-bold flex justify-between items-center text-sm font-body">
                                                Notifications
                                            </div>
                                            <div className="flex flex-col gap-1 mt-2">
                                                {notifications.length === 0 ? (
                                                    <div className="text-center p-4 text-foreground/50 text-sm font-body">No new notifications</div>
                                                ) : (
                                                    notifications.map(n => (
                                                        <div key={n.$id} onClick={() => { 
                                                            if(!n.data.read) markAsRead(n.$id, n.data); 
                                                            setSelectedNotification(n);
                                                            setShowNotifications(false);
                                                        }} className={`p-3 rounded-xl flex gap-3 text-sm cursor-pointer transition-colors font-body ${n.data.read ? 'opacity-60 hover:bg-muted' : 'bg-primary/5 hover:bg-primary/10'}`}>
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

                                {/* User Avatar + Logout */}
                                <div className="flex items-center gap-3 bg-foreground/5 pl-1 pr-3 py-1 rounded-full border border-foreground/10 shadow-sm">
                                    {avatarUrl ? (
                                        <img src={avatarUrl} alt="Avatar" className="w-7 h-7 rounded-full shadow-sm ring-1 ring-foreground/10" />
                                    ) : (
                                        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold ring-1 ring-foreground/10 text-primary font-body">U</div>
                                    )}
                                    <span className="text-sm font-semibold hidden sm:block truncate max-w-[100px] text-foreground/80 font-body">
                                        {user.name?.split(' ')[0] || 'User'}
                                    </span>
                                    <button 
                                        onClick={logout}
                                        title="Log out"
                                        className="text-foreground/40 hover:text-red-500 ml-1 transition-colors cursor-pointer"
                                    >
                                        <LogOut className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button 
                                onClick={login}
                                className="font-body rounded-full px-6 py-2.5 text-sm bg-foreground text-background transition-all hover:scale-[1.03] active:scale-95 shadow-md cursor-pointer"
                            >
                                Begin Journey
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
