import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Map, Train, Bell, Package, Zap, Lock, TerminalSquare, ArrowRight, BookOpen, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';

const Home = () => {
    const { user, login, isAdmin } = useAuth();

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-background selection:bg-primary/30">
            {/* ── Background Image Layer (z-0) ── */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                <div className="absolute inset-0 bg-background/60 dark:bg-background/80 z-10"></div>
                <img 
                    src="https://images.unsplash.com/photo-1614729939124-032f0b56c9ce?auto=format&fit=crop&q=80&w=2000" 
                    alt="Abstract Background" 
                    className="w-full h-full object-cover opacity-30 dark:opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background z-20" />
            </div>

            {/* ── Hero Section (z-10) ── */}
            <section
                className="relative z-10"
                style={{ paddingTop: 'calc(8rem - 75px)' }}
            >
                <div className="flex flex-col items-center justify-center text-center px-6 pb-40">
                    {/* Eyebrow Label */}
                    <div className="text-eyebrow text-primary uppercase animate-fade-rise mb-4 px-3 py-1 bg-primary/10 rounded-full font-bold">
                        Unleash the Power
                    </div>

                    {/* Headline */}
                    <h1
                        className="text-hero-display text-foreground max-w-7xl animate-fade-rise-delay"
                    >
                        Metro Routes, <span className="text-primary italic">the</span>
                        <br />
                        <span className="text-primary italic">premium</span> API.
                    </h1>

                    {/* Description */}
                    <p className="text-body-large max-w-2xl mt-8 text-muted animate-fade-rise-delay-2">
                        Lightning-fast access to Delhi & Noida Metro data. Routes, fares, stations, 
                        and real-time alerts — all in one powerful REST API built for brilliant minds, 
                        fearless makers, and thoughtful developers.
                    </p>

                    {/* CTA Buttons */}
                    <div className="flex flex-col sm:flex-row items-center gap-4 mt-12 animate-fade-rise-delay-3">
                        {!user ? (
                            <button
                                onClick={login}
                                className="text-body-default font-bold rounded-[24px] px-14 py-5 bg-primary text-white transition-all hover:bg-primary-muted hover:shadow-[0_0_20px_rgba(232,96,46,0.4)] active:scale-95 flex items-center gap-3 shadow-lg group cursor-pointer"
                            >
                                <Lock className="w-4 h-4" />
                                Get API Key
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                        ) : (
                            <Link
                                to="/dashboard"
                                className="text-body-default font-bold rounded-[24px] px-14 py-5 bg-primary text-white transition-all hover:bg-primary-muted hover:shadow-[0_0_20px_rgba(232,96,46,0.4)] active:scale-95 flex items-center gap-3 shadow-lg group"
                            >
                                <TerminalSquare className="w-4 h-4" />
                                Go to Dashboard
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </Link>
                        )}
                        {isAdmin && (
                            <Link
                                to="/explorer"
                                className="text-body-default font-bold rounded-[24px] px-10 py-5 bg-card border border-border text-foreground transition-all hover:border-primary/50 hover:text-primary active:scale-95 flex items-center gap-3 group shadow-card-warm-inset"
                            >
                                <Compass className="w-4 h-4" />
                                API Explorer
                            </Link>
                        )}
                        <Link
                            to="/docs"
                            className="text-body-default font-bold rounded-[24px] px-10 py-5 bg-card border border-border text-foreground transition-all hover:border-primary/50 hover:text-primary active:scale-95 flex items-center gap-3 group shadow-card-warm-inset"
                        >
                            <BookOpen className="w-4 h-4" />
                            View Docs
                        </Link>
                    </div>
                </div>
            </section>

            {/* ── Stats Banner ── */}
            <section className="relative z-10 border-y border-border/50 bg-card/30 backdrop-blur-sm">
                <div className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-4 animate-fade-rise-delay-3">
                    <div className="flex flex-col items-center justify-center">
                        <div className="text-large-display-alt text-foreground">250+</div>
                        <div className="text-eyebrow text-muted mt-2 uppercase">Stations</div>
                    </div>
                    <div className="flex flex-col items-center justify-center sm:border-x border-border/50">
                        <div className="text-large-display-alt text-foreground">11</div>
                        <div className="text-eyebrow text-muted mt-2 uppercase">Metro Lines</div>
                    </div>
                    <div className="flex flex-col items-center justify-center">
                        <div className="text-large-display-alt text-primary">&lt; 100ms</div>
                        <div className="text-eyebrow text-muted mt-2 uppercase">Avg Response</div>
                    </div>
                </div>
            </section>

            {/* ── Terminal Preview ── */}
            <section className="relative z-10 py-24 px-6">
                <div className="max-w-3xl mx-auto relative">
                    {/* Decorative glow behind terminal */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-primary/10 blur-[100px] -z-10 rounded-full"></div>
                    
                    <div className="text-center mb-12">
                        <h2 className="text-hero-display !text-5xl text-foreground animate-fade-rise">See it in action</h2>
                        <p className="text-subheading text-muted mt-4 animate-fade-rise-delay">A single API call. Instant metro intelligence.</p>
                    </div>
                    
                    <div className="bg-card shadow-card-glow rounded-[24px] border border-border overflow-hidden animate-fade-rise-delay-2 p-1">
                        <div className="bg-[#111] dark:bg-[#09090b] rounded-[20px] p-6 text-left border border-white/5">
                            <div className="flex items-center gap-2 mb-6">
                                <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                                <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                                <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                                <span className="ml-3 text-white/40 text-xs font-mono font-medium tracking-wide">bash ~ /delhi-metro</span>
                            </div>
                            <div className="font-mono text-sm space-y-4">
                                <div className="flex items-start gap-3">
                                    <span className="text-primary mt-0.5">➜</span>
                                    <div className="flex-1 break-all">
                                        <span className="text-primary-muted font-bold">curl</span>
                                        <span className="text-white/90"> api.metro.net/v2/route?from=DWSE&to=HUCC</span>
                                    </div>
                                </div>
                                <div className="pl-6 animate-pulse text-white/50 flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 bg-primary/50 rounded-full"></div>
                                    Calculating optimal route...
                                </div>
                                <div className="pl-6 text-primary-muted font-medium">✓ Route found (32 mins, 1 interchange)</div>
                                <div className="pl-6 text-white/70">
                                    <pre className="mt-2 text-xs opacity-90 bg-black/50 p-4 rounded-xl border border-white/5">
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
            </section>

            {/* ── Features Section ── */}
            <section className="relative z-10 py-32">
                <div className="max-w-6xl mx-auto px-6 relative z-10">
                    <div className="text-center mb-20">
                        <div className="text-eyebrow text-primary uppercase mb-4 tracking-widest font-bold">Features</div>
                        <h2 className="text-hero-display !text-5xl text-foreground mb-6">Built for Developers</h2>
                        <p className="text-subheading text-muted max-w-2xl mx-auto">Everything you need to build amazing metro transit applications, right out of the box.</p>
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
    <div className="bg-card shadow-card-warm-inset p-8 rounded-[18px] hover-lift border border-border/60 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-2xl -mr-10 -mt-10 transition-colors group-hover:bg-primary/20" />
        <div className="w-14 h-14 rounded-[12px] bg-primary/10 text-primary flex items-center justify-center mb-6 shadow-inner ring-1 ring-primary/20 transition-transform group-hover:scale-110">
            {React.cloneElement(icon, { className: "w-7 h-7" })}
        </div>
        <h3 className="text-card-heading !text-3xl mb-3 text-foreground">{title}</h3>
        <p className="text-body-default text-muted leading-relaxed">{desc}</p>
    </div>
);

export default Home;
