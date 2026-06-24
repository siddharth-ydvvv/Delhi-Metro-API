import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Train, Sun, Moon, LogOut } from 'lucide-react';
import { Client, Avatars } from 'appwrite';
import { CONFIG } from '../config';

const client = new Client()
    .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
    .setProject(CONFIG.APPWRITE_PROJECT_ID);
const avatars = new Avatars(client);

const Navbar = () => {
    const { user, isAdmin, login, logout } = useAuth();
    const { themeMode, toggleTheme } = useTheme();
    const location = useLocation();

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
        </nav>
    );
};

export default Navbar;
