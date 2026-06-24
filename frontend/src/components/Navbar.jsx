import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Train, Sun, Moon } from 'lucide-react';

const Navbar = () => {
    const { user, isAdmin, login, logout } = useAuth();
    const { themeMode, toggleTheme } = useTheme();
    const location = useLocation();

    return (
        <nav className="sticky top-0 z-50 glass w-full">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
                <Link to="/" className="flex items-center gap-2 font-bold text-xl hover:opacity-80 transition-opacity">
                    <Train className="text-primary" />
                    <span>Metro Routes</span>
                    {isAdmin && <span className="bg-primary/20 text-primary text-xs px-2 py-0.5 rounded-full font-semibold ml-2">ADMIN</span>}
                </Link>

                <div className="flex items-center gap-6">
                    <div className="hidden md:flex gap-6 font-medium text-sm text-foreground/80">
                        <Link to="/" className={location.pathname === '/' ? 'text-primary' : 'hover:text-primary transition-colors'}>Home</Link>
                        {user && <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'text-primary' : 'hover:text-primary transition-colors'}>Dashboard</Link>}
                        {isAdmin && <Link to="/admin" className={location.pathname === '/admin' ? 'text-primary' : 'hover:text-primary transition-colors'}>Admin Panel</Link>}
                    </div>

                    <div className="flex items-center gap-4 border-l border-border pl-4">
                        <button 
                            onClick={toggleTheme}
                            title="Toggle theme"
                            className="inline-flex items-center justify-center rounded-md hover:bg-muted text-foreground transition-colors p-2"
                        >
                            {themeMode === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                        </button>
                        
                        {user ? (
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-medium hidden sm:block truncate max-w-[120px]">
                                    {user.name || user.email}
                                </span>
                                <button 
                                    onClick={logout}
                                    className="text-sm font-medium text-red-500 hover:bg-red-500/10 px-3 py-1.5 rounded-md transition-colors"
                                >
                                    Log out
                                </button>
                            </div>
                        ) : (
                            <button 
                                onClick={login}
                                className="bg-primary hover:bg-primary/90 text-white text-sm font-medium px-4 py-2 rounded-md transition-colors shadow-sm"
                            >
                                Sign in with Google
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
