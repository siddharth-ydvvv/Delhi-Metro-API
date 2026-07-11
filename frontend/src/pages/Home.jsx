import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Map, Train, Bell, Package, Zap, Lock, TerminalSquare, ArrowRight, BookOpen, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import VideoBackground from '../components/VideoBackground';

const Home = () => {
    const { user, login, isAdmin } = useAuth();

    return (
        <div className="relative min-h-screen w-full overflow-hidden bg-background">
            {/* ── Video Background Layer (z-0) ── */}
            <VideoBackground />

            {/* ── Hero Section (z-10) ── */}
            <section
                className="relative z-10"
                style={{ paddingTop: 'calc(8rem - 75px)' }}
            >
                <div className="flex flex-col items-center justify-center text-center px-6 pb-40">
                    {/* Headline */}
                    <h1
                        className="font-display text-5xl sm:text-7xl md:text-8xl font-normal max-w-7xl animate-fade-rise"
                        style={{ lineHeight: 0.95, letterSpacing: '-2.46px' }}
                    >
                        <span className="text-foreground">Metro Routes, </span>
                        <em className="text-foreground/50 italic">the</em>
                        <br />
                        <em className="text-foreground/50 italic">premium</em>
                        <span className="text-foreground"> API.</span>
                    </h1>

                    {/* Description */}
                    <p className="font-body text-base sm:text-lg max-w-2xl mt-8 leading-relaxed text-foreground/50 animate-fade-rise-delay">
                        Lightning-fast access to Delhi & Noida Metro data. Routes, fares, stations, 
                        and real-time alerts — all in one powerful REST API built for brilliant minds, 
                        fearless makers, and thoughtful developers.
                    </p>

                    {/* CTA Buttons */}
                    <div className="flex flex-col sm:flex-row items-center gap-4 mt-12 animate-fade-rise-delay-2">
                        {!user ? (
                            <button
                                onClick={login}
                                className="font-body rounded-full px-14 py-5 text-base bg-foreground text-background transition-all hover:scale-[1.03] active:scale-95 flex items-center gap-3 shadow-lg group cursor-pointer"
                            >
                                <Lock className="w-4 h-4" />
                                Get API Key
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </button>
                        ) : (
                            <Link
                                to="/dashboard"
                                className="font-body rounded-full px-14 py-5 text-base bg-foreground text-background transition-all hover:scale-[1.03] active:scale-95 flex items-center gap-3 shadow-lg group"
                            >
                                <TerminalSquare className="w-4 h-4" />
                                Go to Dashboard
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </Link>
                        )}
                        {isAdmin && (
                            <Link
                                to="/explorer"
                                className="font-body rounded-full px-10 py-5 text-base border border-foreground/20 text-foreground/70 transition-all hover:scale-[1.03] hover:border-foreground/40 active:scale-95 flex items-center gap-3 group"
                            >
                                <Compass className="w-4 h-4" />
                                API Explorer
                            </Link>
                        )}
                        <Link
                            to="/docs"
                            className="font-body rounded-full px-10 py-5 text-base border border-foreground/20 text-foreground/70 transition-all hover:scale-[1.03] hover:border-foreground/40 active:scale-95 flex items-center gap-3 group"
                        >
                            <BookOpen className="w-4 h-4" />
                            View Docs
                        </Link>
                    </div>
                </div>
            </section>

            {/* ── Stats Banner ── */}
            <section className="relative z-10 border-y border-foreground/10">
                <div className="max-w-5xl mx-auto px-6 py-16 grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-4 animate-fade-rise-delay-3">
                    <div className="flex flex-col items-center justify-center">
                        <div className="font-display text-5xl md:text-6xl font-normal text-foreground tracking-tight">250+</div>
                        <div className="font-body text-sm text-foreground/40 mt-2 uppercase tracking-[0.2em]">Stations</div>
                    </div>
                    <div className="flex flex-col items-center justify-center sm:border-x border-foreground/10">
                        <div className="font-display text-5xl md:text-6xl font-normal text-foreground tracking-tight">11</div>
                        <div className="font-body text-sm text-foreground/40 mt-2 uppercase tracking-[0.2em]">Metro Lines</div>
                    </div>
                    <div className="flex flex-col items-center justify-center">
                        <div className="font-display text-5xl md:text-6xl font-normal text-foreground tracking-tight">&lt; 100ms</div>
                        <div className="font-body text-sm text-foreground/40 mt-2 uppercase tracking-[0.2em]">Avg Response</div>
                    </div>
                </div>
            </section>

            {/* ── Terminal Preview ── */}
            <section className="relative z-10 py-24 px-6">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="font-display text-3xl sm:text-5xl text-foreground tracking-tight animate-fade-rise">See it in action</h2>
                        <p className="font-body text-foreground/50 mt-4 text-lg animate-fade-rise-delay">A single API call. Instant metro intelligence.</p>
                    </div>
                    <div className="glass-panel rounded-3xl border border-border/50 shadow-2xl overflow-hidden animate-fade-rise-delay-2">
                        <div className="bg-[#0f172a] dark:bg-[#09090b] rounded-2xl p-6 m-2 text-left border border-white/5">
                            <div className="flex items-center gap-2 mb-6">
                                <div className="w-3 h-3 rounded-full bg-red-500/80 hover:bg-red-500 transition-colors cursor-pointer"></div>
                                <div className="w-3 h-3 rounded-full bg-yellow-500/80 hover:bg-yellow-500 transition-colors cursor-pointer"></div>
                                <div className="w-3 h-3 rounded-full bg-green-500/80 hover:bg-green-500 transition-colors cursor-pointer"></div>
                                <span className="ml-3 text-white/40 text-xs font-mono font-medium tracking-wide">bash ~ /delhi-metro</span>
                            </div>
                            <div className="font-mono text-sm space-y-4">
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
            </section>

            {/* ── Features Section ── */}
            <section className="relative z-10 py-32">
                <div className="absolute inset-0 bg-muted/30 -z-10 border-y border-border/50" />
                <div className="max-w-6xl mx-auto px-6 relative z-10">
                    <div className="text-center mb-20">
                        <h2 className="font-display text-4xl md:text-5xl text-foreground tracking-tight mb-6">Built for Developers</h2>
                        <p className="font-body text-xl text-foreground/50 max-w-2xl mx-auto">Everything you need to build amazing metro transit applications, right out of the box.</p>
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
        <h3 className="font-display text-2xl mb-3 tracking-tight text-foreground">{title}</h3>
        <p className="font-body text-foreground/60 leading-relaxed">{desc}</p>
    </div>
);

export default Home;
