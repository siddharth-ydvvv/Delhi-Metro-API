import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Map, Train, Bell, Package, Zap, Lock, TerminalSquare, Server, ArrowRight, Code, Activity, BookOpen, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import AnimatedMap from '../components/AnimatedMap';

const Home = () => {
    const { user, login, isAdmin } = useAuth();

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
                            <Link to="/dashboard" className="bg-primary hover:bg-primary/90 text-white font-bold py-4 px-10 rounded-2xl shadow-xl shadow-primary/25 transition-all hover:-translate-y-1 active:scale-95 w-full sm:w-auto flex items-center justify-center gap-3 text-lg group">
                                <TerminalSquare className="w-5 h-5" /> Go to Dashboard
                                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </Link>
                        )}
                        {isAdmin && (
                            <Link to="/explorer" className="bg-[#8b5cf6] hover:bg-[#8b5cf6]/90 text-white font-bold py-4 px-10 rounded-2xl shadow-xl shadow-[#8b5cf6]/20 transition-all hover:-translate-y-1 active:scale-95 w-full sm:w-auto flex items-center justify-center gap-3 text-lg group">
                                <Compass className="w-5 h-5" /> Try API Explorer
                                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </Link>
                        )}
                        <Link to="/docs" className="glass-panel hover:bg-muted/50 font-bold py-4 px-10 rounded-2xl transition-all w-full sm:w-auto flex items-center justify-center gap-3 text-lg hover-lift ring-1 ring-border/50 text-foreground/80">
                            <BookOpen className="w-5 h-5" /> View Docs
                        </Link>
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
                    
                    {/* Live Animation & Terminal Preview */}
                    <div className="mt-20 grid lg:grid-cols-2 gap-8 items-center text-left relative max-w-6xl mx-auto">
                        <div className="order-2 lg:order-1 relative group w-full h-full flex flex-col justify-center">
                            <div className="absolute inset-0 bg-primary/20 blur-3xl -z-10 rounded-full mix-blend-screen opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                            <AnimatedMap />
                        </div>
                        <div className="order-1 lg:order-2 relative w-full h-full flex flex-col justify-center">
                            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent z-10 bottom-0 pointer-events-none" />
                            <div className="glass-panel p-2 rounded-3xl border border-border/50 shadow-2xl relative overflow-hidden h-full max-h-[400px]">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
                                <div className="bg-[#0f172a] dark:bg-[#09090b] rounded-[20px] p-6 text-left border border-white/5 h-full flex flex-col overflow-y-auto custom-scrollbar">
                                    <div className="flex items-center gap-2 mb-6">
                                        <div className="w-3 h-3 rounded-full bg-red-500/80 hover:bg-red-500 transition-colors cursor-pointer"></div>
                                        <div className="w-3 h-3 rounded-full bg-yellow-500/80 hover:bg-yellow-500 transition-colors cursor-pointer"></div>
                                        <div className="w-3 h-3 rounded-full bg-green-500/80 hover:bg-green-500 transition-colors cursor-pointer"></div>
                                        <span className="ml-3 text-white/40 text-xs font-mono font-medium tracking-wide">bash ~ /delhi-metro</span>
                                    </div>
                                    <div className="font-mono text-sm space-y-4 flex-1">
                                        <div className="flex items-start gap-3">
                                            <span className="text-green-400 mt-0.5">➜</span>
                                            <div className="flex-1 break-all">
                                                <span className="text-blue-300 font-bold">curl</span>
                                                <span className="text-white/90"> api.metro.net/v2/route?from=DWSE&to=HUCC</span>
                                            </div>
                                        </div>
                                        <div className="pl-6 animate-pulse text-white/50 flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 bg-white/50 rounded-full"></div>
                                            Calculating optimal route...
                                        </div>
                                        <div className="pl-6 text-emerald-400 font-medium">✓ Route found (32 mins, 1 interchange)</div>
                                        <div className="pl-6 text-white/70">
                                            <pre className="mt-2 text-xs opacity-90 bg-black/30 p-4 rounded-xl border border-white/5">
{`{
  "status": 200,
  "data": {
    "fare": 40,
    "time": 32,
    "stations": 12,
    "path": [
      "Dwarka Sector 21", 
      "...", 
      "Rajiv Chowk", 
      "...", 
      "Hauz Khas"
    ]
  }
}`}
                                            </pre>
                                        </div>
                                    </div>
                                </div>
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
