import React from 'react';
import { Activity } from 'lucide-react';

const AnimatedMap = () => {
    return (
        <div className="relative w-full h-[400px] flex items-center justify-center p-6 bg-background/50 rounded-3xl border border-border/50 shadow-2xl overflow-hidden glass-panel">
            {/* Ambient glow behind the map */}
            <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-accent/10 opacity-60"></div>
            
            <svg 
                viewBox="0 0 800 500" 
                className="w-full h-full drop-shadow-lg relative z-10"
                preserveAspectRatio="xMidYMid meet"
            >
                <defs>
                    <linearGradient id="line-gradient-1" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="var(--primary)" />
                        <stop offset="100%" stopColor="#3b82f6" />
                    </linearGradient>
                    <linearGradient id="line-gradient-2" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="var(--accent)" />
                        <stop offset="100%" stopColor="#ef4444" />
                    </linearGradient>
                    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                            <feMergeNode in="blur"/>
                            <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                    </filter>
                    
                    {/* Pulsing animation for active stations */}
                    <style>
                        {`
                        @keyframes pulse-glow {
                            0%, 100% { filter: drop-shadow(0 0 2px var(--primary)); transform: scale(1); }
                            50% { filter: drop-shadow(0 0 10px var(--primary)); transform: scale(1.3); }
                        }
                        @keyframes dash {
                            to { stroke-dashoffset: -1000; }
                        }
                        
                        .station-dot {
                            animation: pulse-glow 3s infinite ease-in-out;
                            transform-origin: center;
                            transform-box: fill-box;
                        }
                        .station-dot-delay {
                            animation: pulse-glow 3s infinite ease-in-out;
                            animation-delay: 1.5s;
                            transform-origin: center;
                            transform-box: fill-box;
                        }
                        .path-flow {
                            stroke-dasharray: 10 15;
                            animation: dash 20s linear infinite;
                        }
                        `}
                    </style>
                </defs>

                {/* Metro Lines (Background/Solid) */}
                <path d="M 100 350 C 200 350, 300 200, 450 250 S 600 100, 700 150" fill="none" stroke="url(#line-gradient-1)" strokeWidth="6" strokeLinecap="round" opacity="0.3" />
                <path d="M 150 150 Q 300 100, 450 250 T 650 400" fill="none" stroke="url(#line-gradient-2)" strokeWidth="6" strokeLinecap="round" opacity="0.3" />

                {/* Metro Lines (Animated dashed flow) */}
                <path d="M 100 350 C 200 350, 300 200, 450 250 S 600 100, 700 150" fill="none" stroke="url(#line-gradient-1)" strokeWidth="4" className="path-flow" />
                <path d="M 150 150 Q 300 100, 450 250 T 650 400" fill="none" stroke="url(#line-gradient-2)" strokeWidth="4" className="path-flow" style={{animationDirection: 'reverse', animationDuration: '25s'}} />

                {/* Interchange Station */}
                <circle cx="450" cy="250" r="14" fill="var(--background)" stroke="var(--foreground)" strokeWidth="4" className="station-dot" filter="url(#glow)" />
                <circle cx="450" cy="250" r="6" fill="var(--foreground)" />

                {/* Line 1 Stations */}
                <circle cx="100" cy="350" r="8" fill="var(--background)" stroke="var(--primary)" strokeWidth="3" className="station-dot-delay" />
                <circle cx="280" cy="225" r="8" fill="var(--background)" stroke="var(--primary)" strokeWidth="3" />
                <circle cx="615" cy="118" r="8" fill="var(--background)" stroke="var(--primary)" strokeWidth="3" className="station-dot" />
                <circle cx="700" cy="150" r="8" fill="var(--background)" stroke="var(--primary)" strokeWidth="3" className="station-dot-delay" />

                {/* Line 2 Stations */}
                <circle cx="150" cy="150" r="8" fill="var(--background)" stroke="var(--accent)" strokeWidth="3" className="station-dot" />
                <circle cx="290" cy="115" r="8" fill="var(--background)" stroke="var(--accent)" strokeWidth="3" className="station-dot-delay" />
                <circle cx="550" cy="325" r="8" fill="var(--background)" stroke="var(--accent)" strokeWidth="3" />
                <circle cx="650" cy="400" r="8" fill="var(--background)" stroke="var(--accent)" strokeWidth="3" className="station-dot" />

                {/* Labels */}
                <text x="450" y="220" textAnchor="middle" fill="var(--foreground)" className="font-bold text-lg opacity-80 drop-shadow-md tracking-wider">Rajiv Chowk</text>
                <text x="100" y="380" textAnchor="middle" fill="var(--foreground)" className="font-semibold text-sm opacity-60">Dwarka Sector 21</text>
                <text x="700" y="180" textAnchor="middle" fill="var(--foreground)" className="font-semibold text-sm opacity-60">Noida Electronic City</text>
            </svg>

            {/* Floating live metrics over the map */}
            <div className="absolute top-6 left-6 glass-panel px-4 py-2 rounded-xl text-xs font-bold text-primary flex items-center gap-2 shadow-lg border border-primary/20 backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span> Live Tracking
            </div>
            <div className="absolute bottom-6 right-6 glass-panel px-4 py-2 rounded-xl text-xs font-bold text-accent flex items-center gap-2 shadow-lg border border-accent/20 backdrop-blur-md">
                <Activity className="w-4 h-4" /> System Optimal
            </div>
        </div>
    );
};

export default AnimatedMap;
