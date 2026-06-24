import React, { useState } from 'react';
import { Play, Check, Copy, Activity, AlertTriangle, Terminal } from 'lucide-react';

const ApiDocsInteractive = ({ apiKeyData }) => {
    const [copiedSnippet, setCopiedSnippet] = useState('');
    const [sandboxEndpoint, setSandboxEndpoint] = useState('/api/v2/route');
    const [sandboxParams, setSandboxParams] = useState({ from: 'DWSE', to: 'HUCC', line: '' });
    const [sandboxResponse, setSandboxResponse] = useState(null);
    const [sandboxLoading, setSandboxLoading] = useState(false);

    const handleCopySnippet = (type, text) => {
        navigator.clipboard.writeText(text);
        setCopiedSnippet(type);
        setTimeout(() => setCopiedSnippet(''), 2000);
    };

    const runSandboxRequest = async () => {
        setSandboxLoading(true);
        setSandboxResponse(null);
        
        let url = `https://metro-routes-api.onrender.com${sandboxEndpoint}`;
        const searchParams = new URLSearchParams();
        
        if (sandboxEndpoint === '/api/v2/route') {
            if (sandboxParams.from) searchParams.append('from', sandboxParams.from);
            if (sandboxParams.to) searchParams.append('to', sandboxParams.to);
        } else if (sandboxEndpoint === '/api/v2/stations') {
            if (sandboxParams.line) searchParams.append('line', sandboxParams.line.toLowerCase());
        }

        const queryString = searchParams.toString();
        if (queryString) {
            url += `?${queryString}`;
        }

        try {
            const res = await fetch(url, {
                method: 'GET',
                headers: {
                    'x-api-key': apiKeyData?.apiKey || ''
                }
            });
            const data = await res.json();
            setSandboxResponse({ status: res.status, data });
        } catch (error) {
            setSandboxResponse({ status: 'Error', data: { detail: error.message } });
        } finally {
            setSandboxLoading(false);
        }
    };

    return (
        <div className="space-y-10">
            <div>
                <h3 className="font-bold text-xl mb-3 text-foreground border-b border-border/50 pb-2">Overview</h3>
                <p className="text-foreground/80 leading-relaxed mb-4">
                    Welcome to the Delhi Metro API! This RESTful API allows you to integrate real-time metro routing, station information, and fare calculations directly into your application. 
                    Below is a comprehensive guide to help you get started quickly.
                </p>
                
                <div className="bg-muted/30 border border-border/50 rounded-xl p-5 mb-4">
                    <h4 className="font-bold text-sm text-foreground/70 uppercase tracking-wider mb-2">Base URL</h4>
                    <code className="text-primary font-mono text-sm bg-primary/10 px-3 py-1.5 rounded-lg">https://metro-routes-api.onrender.com/api/v2</code>
                </div>
                
                <div className="bg-muted/30 border border-border/50 rounded-xl p-5">
                    <h4 className="font-bold text-sm text-foreground/70 uppercase tracking-wider mb-2">Authentication</h4>
                    <p className="text-sm text-foreground/80 mb-3">All API requests require your unique API key to be passed in the headers. Do not expose this key in public client-side code.</p>
                    <div className="bg-[#1e1e1e] rounded-lg p-3 overflow-x-auto">
                        <pre className="text-[#d4d4d4] font-mono text-sm">x-api-key: {apiKeyData?.apiKey}</pre>
                    </div>
                </div>
            </div>

            {/* Interactive Sandbox */}
            <div>
                <h3 className="font-bold text-xl mb-4 text-foreground border-b border-border/50 pb-2 flex items-center gap-2">
                    <Terminal className="w-5 h-5 text-accent" /> Interactive Sandbox
                </h3>
                <p className="text-foreground/70 text-sm mb-4">Test the API directly from your browser using your active API key.</p>
                
                <div className="bg-background border border-border rounded-2xl overflow-hidden shadow-lg shadow-black/5">
                    <div className="p-4 bg-muted/40 border-b border-border flex flex-col sm:flex-row gap-4">
                        <div className="flex-1">
                            <label className="block text-xs font-bold uppercase tracking-wider text-foreground/60 mb-1.5">Endpoint</label>
                            <select 
                                value={sandboxEndpoint}
                                onChange={(e) => setSandboxEndpoint(e.target.value)}
                                className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-primary/20"
                            >
                                <option value="/api/v2/route">GET /api/v2/route</option>
                                <option value="/api/v2/stations">GET /api/v2/stations</option>
                            </select>
                        </div>
                        
                        <div className="flex-[2] flex gap-3">
                            {sandboxEndpoint === '/api/v2/route' ? (
                                <>
                                    <div className="flex-1">
                                        <label className="block text-xs font-bold uppercase tracking-wider text-foreground/60 mb-1.5">From Station</label>
                                        <input 
                                            type="text" 
                                            value={sandboxParams.from}
                                            onChange={(e) => setSandboxParams({...sandboxParams, from: e.target.value.toUpperCase()})}
                                            placeholder="e.g. DWSE"
                                            className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-primary/20 uppercase"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-xs font-bold uppercase tracking-wider text-foreground/60 mb-1.5">To Station</label>
                                        <input 
                                            type="text" 
                                            value={sandboxParams.to}
                                            onChange={(e) => setSandboxParams({...sandboxParams, to: e.target.value.toUpperCase()})}
                                            placeholder="e.g. HUCC"
                                            className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-primary/20 uppercase"
                                        />
                                    </div>
                                </>
                            ) : (
                                <div className="flex-1">
                                    <label className="block text-xs font-bold uppercase tracking-wider text-foreground/60 mb-1.5">Line Color (Optional)</label>
                                    <input 
                                        type="text" 
                                        value={sandboxParams.line}
                                        onChange={(e) => setSandboxParams({...sandboxParams, line: e.target.value})}
                                        placeholder="e.g. yellow"
                                        className="w-full bg-card border border-border rounded-lg px-3 py-2 text-sm font-mono outline-none focus:ring-2 focus:ring-primary/20"
                                    />
                                </div>
                            )}
                            
                            <div className="flex items-end">
                                <button 
                                    onClick={runSandboxRequest}
                                    disabled={sandboxLoading}
                                    className="bg-primary hover:bg-primary/90 text-white px-5 py-2 rounded-lg font-bold text-sm h-[38px] flex items-center gap-2 transition-all active:scale-95 disabled:opacity-70 disabled:active:scale-100 whitespace-nowrap"
                                >
                                    {sandboxLoading ? (
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        <Play className="w-4 h-4" fill="currentColor" />
                                    )}
                                    Run
                                </button>
                            </div>
                        </div>
                    </div>
                    
                    <div className="bg-[#0d0d0d] min-h-[200px] max-h-[400px] overflow-y-auto p-4 relative">
                        {sandboxResponse ? (
                            <div>
                                <div className="absolute top-4 right-4 flex gap-2">
                                    <span className={`text-xs font-bold px-2 py-1 rounded-md bg-opacity-20 ${sandboxResponse.status === 200 ? 'bg-green-500 text-green-400' : 'bg-red-500 text-red-400'}`}>
                                        Status: {sandboxResponse.status}
                                    </span>
                                </div>
                                <pre className="text-green-400 font-mono text-[13px] leading-relaxed">
                                    {JSON.stringify(sandboxResponse.data, null, 2)}
                                </pre>
                            </div>
                        ) : (
                            <div className="h-full flex items-center justify-center text-[#4a4a4a] font-mono text-sm">
                                // Response will appear here...
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* SDKs and Snippets */}
            <div>
                <h3 className="font-bold text-xl mb-4 text-foreground border-b border-border/50 pb-2">SDKs & Snippets</h3>
                <p className="text-foreground/70 text-sm mb-4">Official SDKs and examples using your active key.</p>
                
                <div className="space-y-5">
                    {/* Python SDK */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                                <h4 className="font-bold text-sm">Python SDK (Official)</h4>
                            </div>
                            <button 
                                onClick={() => handleCopySnippet('pysdk', `pip install metro-route-sdk\n\nfrom metro_route import AsyncMetroRouteClient\nimport asyncio\n\nasync def main():\n    client = AsyncMetroRouteClient(api_key="${apiKeyData?.apiKey}")\n    dmrc_plan = await client.plan_journey("DWSE", "HUCC")\n    print(dmrc_plan)\n\nasyncio.run(main())`)}
                                className="text-xs flex items-center gap-1.5 text-foreground/50 hover:text-foreground transition-colors bg-muted/50 hover:bg-muted px-2 py-1 rounded-md"
                            >
                                {copiedSnippet === 'pysdk' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                {copiedSnippet === 'pysdk' ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <div className="bg-[#1e1e1e] rounded-xl p-4 overflow-x-auto border border-border/30">
                            <pre className="text-[#d4d4d4] font-mono text-sm leading-relaxed">
<span className="text-[#c586c0]">pip install</span> metro-route-sdk

<span className="text-[#c586c0]">from</span> metro_route <span className="text-[#c586c0]">import</span> AsyncMetroRouteClient
<span className="text-[#c586c0]">import</span> asyncio

<span className="text-[#569cd6]">async def</span> <span className="text-[#dcdcaa]">main</span>():
    client = AsyncMetroRouteClient(api_key=<span className="text-[#ce9178]">"{apiKeyData?.apiKey}"</span>)
    dmrc_plan = <span className="text-[#c586c0]">await</span> client.plan_journey(<span className="text-[#ce9178]">"DWSE"</span>, <span className="text-[#ce9178]">"HUCC"</span>)
    <span className="text-[#569cd6]">print</span>(dmrc_plan)

asyncio.run(main())
                            </pre>
                        </div>
                    </div>

                    {/* Node SDK */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                <h4 className="font-bold text-sm">JavaScript/TypeScript SDK (Official)</h4>
                            </div>
                            <button 
                                onClick={() => handleCopySnippet('jssdk', `npm install metro-route-sdk\n\nimport { MetroRouteClient } from 'metro-route-sdk';\n\nconst client = new MetroRouteClient("${apiKeyData?.apiKey}");\n\nasync function run() {\n    const dmrc = await client.planJourney("DWSE", "HUCC");\n    console.log(dmrc);\n}\nrun();`)}
                                className="text-xs flex items-center gap-1.5 text-foreground/50 hover:text-foreground transition-colors bg-muted/50 hover:bg-muted px-2 py-1 rounded-md"
                            >
                                {copiedSnippet === 'jssdk' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                {copiedSnippet === 'jssdk' ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <div className="bg-[#1e1e1e] rounded-xl p-4 overflow-x-auto border border-border/30">
                            <pre className="text-[#d4d4d4] font-mono text-sm leading-relaxed">
<span className="text-[#c586c0]">npm install</span> metro-route-sdk

<span className="text-[#c586c0]">import</span> <span className="text-[#dcdcaa]">{"{ "}</span>MetroRouteClient<span className="text-[#dcdcaa]">{" }"}</span> <span className="text-[#c586c0]">from</span> <span className="text-[#ce9178]">'metro-route-sdk'</span>;

<span className="text-[#569cd6]">const</span> client = <span className="text-[#569cd6]">new</span> MetroRouteClient(<span className="text-[#ce9178]">"{apiKeyData?.apiKey}"</span>);

<span className="text-[#569cd6]">async function</span> <span className="text-[#dcdcaa]">run</span>() <span className="text-[#dcdcaa]">{"{"}</span>
    <span className="text-[#569cd6]">const</span> dmrc = <span className="text-[#c586c0]">await</span> client.planJourney(<span className="text-[#ce9178]">"DWSE"</span>, <span className="text-[#ce9178]">"HUCC"</span>);
    <span className="text-[#4fc1ff]">console</span>.<span className="text-[#dcdcaa]">log</span>(dmrc);
<span className="text-[#dcdcaa]">{"}"}</span>
run();
                            </pre>
                        </div>
                    </div>

                    {/* cURL */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                <h4 className="font-bold text-sm">cURL (Raw Request)</h4>
                            </div>
                            <button 
                                onClick={() => handleCopySnippet('curl', `curl -X GET "https://metro-routes-api.onrender.com/api/v2/route?from=DWSE&to=HUCC" \\\n  -H "x-api-key: ${apiKeyData?.apiKey}"`)}
                                className="text-xs flex items-center gap-1.5 text-foreground/50 hover:text-foreground transition-colors bg-muted/50 hover:bg-muted px-2 py-1 rounded-md"
                            >
                                {copiedSnippet === 'curl' ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                                {copiedSnippet === 'curl' ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <div className="bg-[#1e1e1e] rounded-xl p-4 overflow-x-auto border border-border/30">
                            <pre className="text-[#d4d4d4] font-mono text-sm leading-relaxed">
<span className="text-[#c586c0]">curl</span> -X GET <span className="text-[#ce9178]">"https://metro-routes-api.onrender.com/api/v2/route?from=DWSE&to=HUCC"</span> \
  -H <span className="text-[#ce9178]">"x-api-key: {apiKeyData?.apiKey}"</span>
                            </pre>
                        </div>
                    </div>
                </div>
            </div>

            {/* Endpoints */}
            <div>
                <h3 className="font-bold text-xl mb-4 text-foreground border-b border-border/50 pb-2">Endpoints Details</h3>
                
                <div className="space-y-4">
                    <div className="bg-background border border-border/60 rounded-xl overflow-hidden shadow-sm hover-lift">
                        <div className="p-4 border-b border-border/40 bg-muted/20 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="bg-blue-500/10 text-blue-600 font-bold px-2 py-1 rounded text-xs">GET</span>
                                <code className="font-mono text-sm font-bold">/api/v2/route</code>
                            </div>
                        </div>
                        <div className="p-4">
                            <p className="text-sm text-foreground/80 mb-3">Calculates the optimal route between two stations including interchanges and travel time.</p>
                            <div className="text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-wider">Query Parameters</div>
                            <ul className="text-sm space-y-1 text-foreground/80 list-disc list-inside ml-2 mb-4">
                                <li><code className="text-primary font-mono text-xs bg-primary/5 px-1.5 py-0.5 rounded border border-primary/10">from</code> (required): Source station code (e.g. DWSE)</li>
                                <li><code className="text-primary font-mono text-xs bg-primary/5 px-1.5 py-0.5 rounded border border-primary/10">to</code> (required): Destination station code (e.g. HUCC)</li>
                            </ul>
                            <div className="text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-wider">Example JSON Response</div>
                            <div className="bg-[#1e1e1e] rounded-lg p-3 overflow-x-auto">
                                <pre className="text-[#d4d4d4] font-mono text-xs">
{`{
  "status": "success",
  "data": {
    "fare": 50,
    "time": "55 min",
    "stations": 24,
    "path": [ "DWSE", "...", "HUCC" ],
    "interchanges": [
      { "station": "Rajiv Chowk", "line": "yellow" }
    ]
  }
}`}
                                </pre>
                            </div>
                        </div>
                    </div>

                    <div className="bg-background border border-border/60 rounded-xl overflow-hidden shadow-sm hover-lift">
                        <div className="p-4 border-b border-border/40 bg-muted/20 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <span className="bg-blue-500/10 text-blue-600 font-bold px-2 py-1 rounded text-xs">GET</span>
                                <code className="font-mono text-sm font-bold">/api/v2/stations</code>
                            </div>
                        </div>
                        <div className="p-4">
                            <p className="text-sm text-foreground/80 mb-3">Returns a list of all active metro stations, their codes, and line associations.</p>
                            <div className="text-xs font-semibold text-foreground/50 mb-2 uppercase tracking-wider">Query Parameters</div>
                            <ul className="text-sm space-y-1 text-foreground/80 list-disc list-inside ml-2">
                                <li><code className="text-primary font-mono text-xs bg-primary/5 px-1.5 py-0.5 rounded border border-primary/10">line</code> (optional): Filter stations by color line (e.g. yellow, blue)</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            {/* Limits and Errors */}
            <div>
                <h3 className="font-bold text-xl mb-4 text-foreground border-b border-border/50 pb-2">Rate Limits & Errors</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-muted/30 rounded-xl p-5 border border-border/50">
                        <h4 className="font-bold mb-2 flex items-center gap-2"><Activity className="w-4 h-4 text-primary" /> Rate Limiting</h4>
                        <p className="text-sm text-foreground/80 leading-relaxed">
                            Your API calls are subject to rate limiting based on your assigned quota. The standard global limit restricts how many API keys you can generate per week. 
                            If you exceed endpoint traffic, you will receive a <code className="bg-background border px-1 py-0.5 rounded text-xs text-red-500">429 Too Many Requests</code> response.
                        </p>
                    </div>
                    <div className="bg-red-500/5 rounded-xl p-5 border border-red-500/20">
                        <h4 className="font-bold mb-2 flex items-center gap-2 text-red-600"><AlertTriangle className="w-4 h-4" /> Common Errors</h4>
                        <ul className="text-sm space-y-2 text-foreground/80">
                            <li><code className="font-bold text-red-500 font-mono text-xs bg-red-500/10 px-1.5 py-0.5 rounded">401</code> - Missing or invalid <code className="text-xs">x-api-key</code> header.</li>
                            <li><code className="font-bold text-red-500 font-mono text-xs bg-red-500/10 px-1.5 py-0.5 rounded">400</code> - Missing required <code className="text-xs">from</code> or <code className="text-xs">to</code> parameters.</li>
                            <li><code className="font-bold text-red-500 font-mono text-xs bg-red-500/10 px-1.5 py-0.5 rounded">404</code> - Station code not found.</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ApiDocsInteractive;
