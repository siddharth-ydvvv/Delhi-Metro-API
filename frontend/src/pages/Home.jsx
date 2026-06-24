import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Map, Train, Bell, Package, Zap, Lock, TerminalSquare, Server } from 'lucide-react';

const Home = () => {
    const { user, login } = useAuth();

    return (
        <div>
            {/* Hero Section */}
            <section className="relative overflow-hidden pt-24 pb-32">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent -z-10" />
                <div className="absolute top-10 right-10 w-96 h-96 bg-primary/20 blur-3xl rounded-full -z-10 opacity-50" />
                
                <div className="max-w-4xl mx-auto px-4 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-8">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                        </span>
                        Now with Noida Metro (NMRC) support
                    </div>
                    <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6">
                        Metro Routes <br/>
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-500">
                            Premium API
                        </span>
                    </h1>
                    <p className="text-xl text-foreground/70 mb-10 max-w-2xl mx-auto leading-relaxed">
                        Lightning-fast access to Delhi & Noida Metro data. Routes, fares, stations, and real-time alerts — all in one powerful REST API.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        {!user ? (
                            <button onClick={login} className="bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-8 rounded-lg shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95 w-full sm:w-auto flex items-center justify-center gap-2">
                                <Lock className="w-5 h-5" /> Get API Key
                            </button>
                        ) : (
                            <a href="/dashboard" className="bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-8 rounded-lg shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95 w-full sm:w-auto flex items-center justify-center gap-2">
                                <TerminalSquare className="w-5 h-5" /> Go to Dashboard
                            </a>
                        )}
                        <a href="https://delhi-metro-api.onrender.com/docs" target="_blank" rel="noreferrer" className="glass hover:bg-muted font-medium py-3 px-8 rounded-lg transition-all w-full sm:w-auto flex items-center justify-center gap-2">
                            <Server className="w-5 h-5 text-foreground/70" /> View Documentation
                        </a>
                    </div>
                    
                    <div className="mt-20 grid grid-cols-3 gap-4 border-t border-border pt-10">
                        <div>
                            <div className="text-3xl font-bold text-foreground">250+</div>
                            <div className="text-sm font-medium text-foreground/60 mt-1">Stations</div>
                        </div>
                        <div>
                            <div className="text-3xl font-bold text-foreground">11</div>
                            <div className="text-sm font-medium text-foreground/60 mt-1">Metro Lines</div>
                        </div>
                        <div>
                            <div className="text-3xl font-bold text-foreground">&lt; 100ms</div>
                            <div className="text-sm font-medium text-foreground/60 mt-1">Avg Response</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-24 bg-muted/50 border-y border-border/50">
                <div className="max-w-6xl mx-auto px-4">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl font-bold tracking-tight mb-4">Built for Developers</h2>
                        <p className="text-lg text-foreground/70 max-w-2xl mx-auto">Everything you need to build amazing metro transit applications, right out of the box.</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <FeatureCard icon={<Map />} title="Journey Planning" desc="Optimal routes with interchange details, travel time estimates, and fare calculations." />
                        <FeatureCard icon={<Train />} title="Station Data" desc="Complete station information including coordinates, lines, and accessibility details." />
                        <FeatureCard icon={<Bell />} title="Live Alerts" desc="Real-time passenger notifications and service disruption alerts." />
                        <FeatureCard icon={<Package />} title="Official SDKs" desc="Native Python and JavaScript SDKs for seamless integration." />
                        <FeatureCard icon={<Zap />} title="Blazing Fast" desc="Sub-100ms response times with intelligent caching and zero cold starts." />
                        <FeatureCard icon={<Lock />} title="Secure" desc="API key authentication with per-user rate limiting and access control." />
                    </div>
                </div>
            </section>
        </div>
    );
};

const FeatureCard = ({ icon, title, desc }) => (
    <div className="glass p-6 rounded-xl hover:shadow-lg transition-all hover:-translate-y-1">
        <div className="w-12 h-12 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
            {icon}
        </div>
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-foreground/70 leading-relaxed">{desc}</p>
    </div>
);

export default Home;
