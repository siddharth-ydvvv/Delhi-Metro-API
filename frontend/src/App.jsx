import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import AdminPanel from './pages/AdminPanel';
import Docs from './pages/Docs';
import Explorer from './pages/Explorer';

const ProtectedRoute = ({ children, requireAdmin = false }) => {
    const { user, isAdmin, loading } = useAuth();
    
    if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
    if (!user) return <Navigate to="/" />;
    if (requireAdmin && !isAdmin) return <Navigate to="/dashboard" />;
    
    return children;
};

const App = () => {
    return (
        <AuthProvider>
            <ThemeProvider>
                <BrowserRouter>
                    <NotificationProvider>
                        <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
                            <Navbar />
                            <main>
                                <Routes>
                                    <Route path="/" element={<Home />} />
                                    <Route path="/explorer" element={
                                        <ProtectedRoute requireAdmin={true}>
                                            <Explorer />
                                        </ProtectedRoute>
                                    } />
                                    <Route path="/docs" element={<Docs />} />
                                    <Route path="/dashboard" element={
                                        <ProtectedRoute>
                                            <Dashboard />
                                        </ProtectedRoute>
                                    } />
                                    <Route path="/admin" element={
                                        <ProtectedRoute requireAdmin={true}>
                                            <AdminPanel />
                                        </ProtectedRoute>
                                    } />
                                </Routes>
                            </main>
                        </div>
                    </NotificationProvider>
                </BrowserRouter>
            </ThemeProvider>
        </AuthProvider>
    );
};

export default App;
