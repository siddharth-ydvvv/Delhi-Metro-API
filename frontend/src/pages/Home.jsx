import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Map, Train, Bell, Package, Zap, Lock, TerminalSquare, Server, ArrowRight } from 'lucide-react';

const Home = () => {
    const { user, login } = useAuth();

    return (
        <div className="overflow-x-hidden">
            {/* Hero Section */}
            <section className="relative pt-32 pb-40">
                {/* Background glowing orbs */}
                <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/20 blur-[100px] rounded-full -z-10 mix-blend-multiply opacity-60 dark:mix-blend-screen" />
                <div className="absolute top-1/3 right-1/4 w-[400px] h-[400px] bg-accent/20 blur-[120px] rounded-full -z-10 mix-blend-multiply opacity-50 dark:mix-blend-screen" />
                
                <div className="max-w-5xl mx-auto px-4 text-center relative z-10">
                    <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full glass-panel text-primary text-sm font-bold mb-10 shadow-sm ring-1 ring-border border border-border/50 hover-lift">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
                        </span>
                        <span>Now with Noida Metro (NMRC) support</span>
                    </div>
                    
                    <h1 className="text-6xl md:text-8xl font-black tracking-tighter mb-8 leading-[1.1]">
                        Metro Routes <br/>
                        <span className="text-gradient">Premium API</span>
                    </h1>
                    
                    <p className="text-xl md:text-2xl text-foreground/70 mb-12 max-w-3xl mx-auto leading-relaxed font-medium">
                        Lightning-fast access to Delhi & Noida Metro data. Routes, fares, stations, and real-time alerts — all in one powerful REST API.
                    </p>
                    
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                        {!user ? (
                            <button onClick={login} className="bg-primary hover:bg-primary/90 text-white font-bold py-4 px-10 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:-translate-y-1 active:scale-95 w-full sm:w-auto flex items-center justify-center gap-3 text-lg group">
                                <Lock className="w-5 h-5" /> Get API Key
                                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </button>
                        ) : (
                            <a href="/dashboard" className="bg-primary hover:bg-primary/90 text-white font-bold py-4 px-10 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:-translate-y-1 active:scale-95 w-full sm:w-auto flex items-center justify-center gap-3 text-lg group">
                                <TerminalSquare className="w-5 h-5" /> Go to Dashboard
                                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </a>
                        )}
                        <a href="https://delhi-metro-api.onrender.com/docs" target="_blank" rel="noreferrer" className="glass-panel hover:bg-muted/50 font-bold py-4 px-10 rounded-2xl transition-all w-full sm:w-auto flex items-center justify-center gap-3 text-lg hover-lift ring-1 ring-border/50 text-foreground/80">
                            <Server className="w-5 h-5" /> View Documentation
                        </a>
                    </div>
                    
                    <div className="mt-32 grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-4 pt-12 border-t border-border/30 max-w-3xl mx-auto">
                        <div className="flex flex-col items-center justify-center">
                            <div className="text-4xl md:text-5xl font-black text-foreground tracking-tight drop-shadow-sm">250+</div>
                            <div className="text-sm font-bold text-foreground/50 mt-2 uppercase tracking-widest">Stations</div>
                        </div>
                        <div className="flex flex-col items-center justify-center sm:border-x border-border/30">
                            <div className="text-4xl md:text-5xl font-black text-foreground tracking-tight drop-shadow-sm">11</div>
                            <div className="text-sm font-bold text-foreground/50 mt-2 uppercase tracking-widest">Metro Lines</div>
                        </div>
                        <div className="flex flex-col items-center justify-center">
                            <div className="text-4xl md:text-5xl font-black text-primary tracking-tight drop-shadow-sm">&lt; 100ms</div>
                            <div className="text-sm font-bold text-foreground/50 mt-2 uppercase tracking-widest">Avg Response</div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section className="py-32 relative">
                <div className="absolute inset-0 bg-muted/30 -z-20 border-y border-border/50" />
                <div className="max-w-6xl mx-auto px-4 relative z-10">
                    <div className="text-center mb-20">
                        <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-6">Built for Developers</h2>
                        <p className="text-xl text-foreground/60 max-w-2xl mx-auto font-medium">Everything you need to build amazing metro transit applications, right out of the box.</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                        <FeatureCard icon={<Map />} title="Journey Planning" desc="Optimal routes with interchange details, travel time estimates, and fare calculations." />
                        <FeatureCard icon={<Train />} title="Station Data" desc="Complete station information including coordinates, lines, and accessibility details." />
                        <FeatureCard icon={<Bell />} title="Live Alerts" desc="Real-time passenger notifications and service disruption alerts." />
                        <FeatureCard icon={<Package />} title="Official SDKs" desc="Native Python and JavaScript SDKs for seamless integration into your codebase." />
                        <FeatureCard icon={<Zap />} title="Blazing Fast" desc="Sub-100ms response times with intelligent caching and zero cold starts." />
                        <FeatureCard icon={<Lock />} title="Secure Access" desc="API key authentication with per-user rate limiting and access control panels." />
                    </div>
                </div>
            </section>
        </div>
    );
};

const FeatureCard = ({ icon, title, desc }) => (
    <div className="glass-panel p-8 rounded-3xl hover-lift border border-border/50 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -mr-10 -mt-10 transition-colors group-hover:bg-primary/10" />
        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-6 shadow-inner ring-1 ring-primary/20 transition-transform group-hover:scale-110">
            {React.cloneElement(icon, { className: "w-7 h-7" })}
        </div>
        <h3 className="text-2xl font-bold mb-3 tracking-tight">{title}</h3>
        <p className="text-foreground/60 leading-relaxed font-medium">{desc}</p>
    </div>
);

export default Home;
