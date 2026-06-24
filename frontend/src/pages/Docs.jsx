import React from 'react';
import { BookOpen, Terminal, Code, Map, Shield } from 'lucide-react';

const Docs = () => {
    return (
        <div className="max-w-6xl mx-auto px-4 py-12">
            <div className="flex items-center gap-4 mb-12">
                <div className="bg-primary/10 p-3 rounded-2xl text-primary ring-1 ring-primary/20">
                    <BookOpen className="w-8 h-8" />
                </div>
                <div>
                    <h1 className="text-4xl font-black tracking-tight">API Documentation</h1>
                    <p className="text-foreground/60 text-lg mt-1 font-medium">Learn how to integrate the Metro Route API into your applications.</p>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-8">
                    {/* Intro */}
                    <section className="glass-panel p-8 rounded-3xl border border-border/50">
                        <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                            <Shield className="w-6 h-6 text-primary" />
                            Authentication
                        </h2>
                        <p className="text-foreground/70 leading-relaxed mb-4">
                            All API endpoints (except health checks) are secured and require a valid API key. You must include your API key in the headers of every request.
                        </p>
                        <div className="bg-background/50 p-4 rounded-xl border border-border/50 overflow-x-auto">
                            <code className="text-sm font-mono text-accent">x-api-key: your_api_key_here</code>
                        </div>
                        <p className="text-foreground/70 mt-4 text-sm">
                            Need an API key? Log in and head over to your Dashboard to generate one instantly.
                        </p>
                    </section>

                    {/* Endpoints Overview */}
                    <section className="glass-panel p-8 rounded-3xl border border-border/50">
                        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                            <Map className="w-6 h-6 text-primary" />
                            Available Endpoints (v2)
                        </h2>

                        <div className="space-y-6">
                            <EndpointCard 
                                method="GET" 
                                path="/api/v2/route" 
                                desc="Calculate the optimal route between two stations."
                                params={['from: Station Code', 'to: Station Code']}
                            />
                            <EndpointCard 
                                method="GET" 
                                path="/api/v2/stations" 
                                desc="List all available metro stations and their codes."
                                params={[]}
                            />
                            <EndpointCard 
                                method="GET" 
                                path="/api/v2/lines" 
                                desc="Get data for all metro lines including colors and operating hours."
                                params={[]}
                            />
                        </div>
                    </section>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <div className="glass-panel p-6 rounded-3xl border border-border/50">
                        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            <Code className="w-5 h-5 text-accent" />
                            Official SDKs
                        </h3>
                        <p className="text-foreground/70 text-sm mb-4">
                            Save time by using our official wrappers for Python and Node.js.
                        </p>
                        <div className="space-y-3">
                            <div className="bg-background/50 p-3 rounded-xl border border-border/50">
                                <p className="text-xs text-foreground/50 mb-1 font-bold">PYTHON</p>
                                <code className="text-sm font-mono">pip install metro-route-sdk</code>
                            </div>
                            <div className="bg-background/50 p-3 rounded-xl border border-border/50">
                                <p className="text-xs text-foreground/50 mb-1 font-bold">NODE.JS</p>
                                <code className="text-sm font-mono">npm i metro-route-sdk</code>
                            </div>
                        </div>
                    </div>

                    <div className="glass-panel p-6 rounded-3xl border border-border/50 bg-gradient-to-br from-primary/5 to-transparent">
                        <h3 className="font-bold text-lg mb-2 flex items-center gap-2">
                            <Terminal className="w-5 h-5 text-primary" />
                            Detailed Usage
                        </h3>
                        <p className="text-foreground/70 text-sm mb-4">
                            Ready to start coding? Log in to view detailed code snippets featuring your actual API key, automatically generated for you.
                        </p>
                        <a href="/" className="inline-block bg-primary hover:bg-primary/90 text-white font-bold py-2.5 px-6 rounded-xl transition-all shadow-md active:scale-95 text-sm">
                            Get Started
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

const EndpointCard = ({ method, path, desc, params }) => (
    <div className="border border-border/40 rounded-2xl overflow-hidden hover:border-border/80 transition-colors">
        <div className="bg-muted/30 px-5 py-3 border-b border-border/40 flex items-center gap-3">
            <span className="bg-green-500/10 text-green-600 dark:text-green-400 font-bold text-xs px-2 py-1 rounded">
                {method}
            </span>
            <code className="font-mono text-sm font-bold">{path}</code>
        </div>
        <div className="p-5">
            <p className="text-foreground/80 text-sm mb-3">{desc}</p>
            {params.length > 0 && (
                <div>
                    <p className="text-xs font-bold text-foreground/50 uppercase tracking-wider mb-2">Query Parameters</p>
                    <ul className="list-disc list-inside text-sm text-foreground/70 space-y-1">
                        {params.map((p, i) => <li key={i}>{p}</li>)}
                    </ul>
                </div>
            )}
        </div>
    </div>
);

export default Docs;
