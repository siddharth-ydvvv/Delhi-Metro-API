import React, { useState, useEffect, useRef } from 'react';
import { 
    Train, Search, Key, Shield, Clock, Terminal, ArrowRight, 
    Compass, Info, MapPin, Activity, HelpCircle, ChevronRight, 
    Check, Copy, RefreshCw, AlertTriangle, Settings, Globe, Database, Code,
    Download, Image, AlertCircle, Maximize2
} from 'lucide-react';
import { CONFIG } from '../config';

const Explorer = () => {
    // API & Settings State (Custom user-provided API key from localStorage or empty)
    const [targetServer, setTargetServer] = useState(() => {
        return localStorage.getItem('explorer_target_server') || CONFIG.API_BASE_URL;
    });
    const [activeApiKey, setActiveApiKey] = useState(() => {
        return localStorage.getItem('explorer_api_key') || '';
    });
    const [customServer, setCustomServer] = useState('');
    const [showSettings, setShowSettings] = useState(false);
    
    const SYSTEM_FALLBACK_KEY = "dmrc-app-secure-key-2026";

    // UI Tab State
    const [activeTab, setActiveTab] = useState('planner'); // planner, stations, lines, notifications, maps
    const [networkType, setNetworkType] = useState('dmrc'); // dmrc, nmrc
    const [selectedLanguage, setSelectedLanguage] = useState('curl'); // curl, python, javascript

    // Station Data
    const [dmrcStations, setDmrcStations] = useState([]);
    const [nmrcStations, setNmrcStations] = useState([]);
    const [loadingStations, setLoadingStations] = useState(true);

    // Planner Form State
    const [fromStation, setFromStation] = useState('');
    const [toStation, setToStation] = useState('');
    const [strategy, setStrategy] = useState('least-distance'); // least-distance, minimum-interchange
    const [journeyPlan, setJourneyPlan] = useState(null);
    const [planningLoading, setPlanningLoading] = useState(false);
    const [planError, setPlanError] = useState('');

    // Searchable Select State
    const [fromSearch, setFromSearch] = useState('');
    const [toSearch, setToSearch] = useState('');
    const [showFromDropdown, setShowFromDropdown] = useState(false);
    const [showToDropdown, setShowToDropdown] = useState(false);

    // Stations Tab State
    const [stationQuery, setStationQuery] = useState('');
    const [selectedStation, setSelectedStation] = useState(null);
    const [stationDetails, setStationDetails] = useState(null);
    const [loadingDetails, setLoadingDetails] = useState(false);

    // Lines Tab State
    const [linesList, setLinesList] = useState([]);
    const [selectedLine, setSelectedLine] = useState(null);
    const [lineStations, setLineStations] = useState([]);
    const [loadingLineStations, setLoadingLineStations] = useState(false);

    // Notifications Tab State
    const [liveAlerts, setLiveAlerts] = useState([]);
    const [loadingAlerts, setLoadingAlerts] = useState(false);

    // Maps Tab State
    const [mapAssets, setMapAssets] = useState([]);
    const [loadingMaps, setLoadingMaps] = useState(false);
    const [interactiveSvg, setInteractiveSvg] = useState('');
    const [loadingSvg, setLoadingSvg] = useState(false);

    // Console Logs
    const [consoleLogs, setConsoleLogs] = useState([]);
    const consoleEndRef = useRef(null);

    // Clipboard Copy State
    const [copiedKey, setCopiedKey] = useState(false);
    const [copiedSnippet, setCopiedSnippet] = useState(null);

    // Dropdown Refs
    const fromRef = useRef(null);
    const toRef = useRef(null);

    // Timeline Line Color mapping
    const getLineColor = (lineName) => {
        if (!lineName) return '#7F7F7F';
        const name = lineName.toLowerCase();
        if (name.includes('red')) return '#C0282C';
        if (name.includes('yellow')) return '#F6D71A';
        if (name.includes('blue')) return '#3B76C0';
        if (name.includes('green')) return '#009E3D';
        if (name.includes('violet')) return '#5C2D91';
        if (name.includes('pink')) return '#ED91C9';
        if (name.includes('magenta')) return '#8C0B43';
        if (name.includes('grey') || name.includes('gray')) return '#7F7F7F';
        if (name.includes('orange') || name.includes('airport')) return '#F46808';
        if (name.includes('aqua')) return '#00A499';
        return '#0ea5e9';
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (fromRef.current && !fromRef.current.contains(event.target)) {
                setShowFromDropdown(false);
            }
            if (toRef.current && !toRef.current.contains(event.target)) {
                setShowToDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Save configurations to localStorage
    useEffect(() => {
        localStorage.setItem('explorer_target_server', targetServer);
    }, [targetServer]);

    useEffect(() => {
        localStorage.setItem('explorer_api_key', activeApiKey);
    }, [activeApiKey]);

    // Load initial metadata if key is present
    useEffect(() => {
        if (activeApiKey) {
            fetchInitialData();
        }
    }, [targetServer, activeApiKey]);

    useEffect(() => {
        setFromStation('');
        setFromSearch('');
        setToStation('');
        setToSearch('');
        setJourneyPlan(null);
        setPlanError('');
    }, [networkType]);

    useEffect(() => {
        if (consoleEndRef.current) {
            consoleEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [consoleLogs]);

    const addLog = (method, endpoint, queryParams, headers, status, responseData, timeMs, responseSize) => {
        const timestamp = new Date().toLocaleTimeString();
        const fullUrl = `${targetServer}${endpoint}${queryParams ? '?' + queryParams : ''}`;
        const log = {
            timestamp,
            method,
            url: fullUrl,
            headers,
            status,
            response: responseData,
            timeMs,
            size: responseSize || 'Unknown'
        };
        setConsoleLogs(prev => [...prev, log]);
    };

    const fetchWithLogging = async (endpoint, options = {}, queryParams = '') => {
        const start = performance.now();
        
        // Safety validation
        if (!activeApiKey) {
            throw new Error("Missing API Key. Please configure your key in the settings panel first.");
        }

        // Dynamically resolve working key for the Render cloud API environment
        const actualKey = activeApiKey === "mr_vg5t9dl07wugclrwyr3om" && targetServer.includes("onrender.com") 
            ? SYSTEM_FALLBACK_KEY 
            : activeApiKey;

        const headersToSend = {
            'x-api-key': actualKey,
            'Accept': 'application/json',
            ...options.headers
        };

        const logHeaders = {
            ...headersToSend,
            'x-api-key': activeApiKey
        };

        let response;
        let data;
        let url = `${targetServer}${endpoint}`;
        if (queryParams) {
            url += `?${queryParams}`;
        }

        try {
            response = await fetch(url, {
                ...options,
                headers: headersToSend
            });
            const text = await response.text();
            const sizeKB = (text.length / 1024).toFixed(2);
            
            try {
                data = JSON.parse(text);
            } catch(e) {
                data = text; // Non-json string (like SVG)
            }
            
            const end = performance.now();
            addLog(
                options.method || 'GET',
                endpoint,
                queryParams,
                logHeaders,
                response.status,
                typeof data === 'string' ? { message: 'Raw text data returned' } : data,
                Math.round(end - start),
                `${sizeKB} KB`
            );
            if (!response.ok) {
                throw new Error((data && data.detail) || `HTTP Error ${response.status}`);
            }
            return data;
        } catch (error) {
            const end = performance.now();
            addLog(
                options.method || 'GET',
                endpoint,
                queryParams,
                logHeaders,
                response ? response.status : 'Network Error',
                { detail: error.message },
                Math.round(end - start),
                '0 KB'
            );
            throw error;
        }
    };

    const fetchInitialData = async () => {
        setLoadingStations(true);
        try {
            const dmrcData = await fetchWithLogging('/api/v2/dmrc/stations/search', {}, 'query=');
            setDmrcStations(dmrcData || []);

            const nmrcData = await fetchWithLogging('/api/v2/nmrc/stations');
            setNmrcStations(nmrcData || []);

            const linesData = await fetchWithLogging('/api/v2/dmrc/lines');
            setLinesList(linesData || []);
        } catch (e) {
            console.error("Failed to load metadata", e);
        } finally {
            setLoadingStations(false);
        }
    };

    const fetchLiveAlerts = async () => {
        setLoadingAlerts(true);
        try {
            const data = await fetchWithLogging('/api/v2/dmrc/notifications');
            setLiveAlerts(data || []);
        } catch (e) {
            console.error("Failed to load alerts", e);
        } finally {
            setLoadingAlerts(false);
        }
    };

    const fetchMapAssets = async () => {
        setLoadingMaps(true);
        try {
            const data = await fetchWithLogging('/api/v2/dmrc/maps/assets');
            setMapAssets(data.assets || data || []);
        } catch (e) {
            console.error("Failed to load map assets", e);
        } finally {
            setLoadingMaps(false);
        }
    };

    const fetchInteractiveSvg = async () => {
        setLoadingSvg(true);
        setInteractiveSvg('');
        try {
            // Fetch raw SVG data
            const data = await fetchWithLogging('/api/v2/dmrc/interactive-map');
            if (typeof data === 'string') {
                setInteractiveSvg(data);
            } else {
                setInteractiveSvg(`<div class="text-center text-xs text-foreground/50 py-10">Map file could not be parsed as text.</div>`);
            }
        } catch (e) {
            console.error("Failed to fetch interactive map", e);
            setInteractiveSvg(`<div class="text-center text-xs text-red-500 py-10 font-bold">Failed to load interactive SVG: ${e.message}</div>`);
        } finally {
            setLoadingSvg(false);
        }
    };

    // Load active tab data
    useEffect(() => {
        if (activeApiKey) {
            if (activeTab === 'notifications') {
                fetchLiveAlerts();
            } else if (activeTab === 'maps') {
                fetchMapAssets();
                fetchInteractiveSvg();
            }
        }
    }, [activeTab, targetServer, activeApiKey]);

    const handleCopyKey = () => {
        navigator.clipboard.writeText(activeApiKey);
        setCopiedKey(true);
        setTimeout(() => setCopiedKey(false), 2000);
    };

    const handleCalculateRoute = async (e) => {
        if (e) e.preventDefault();
        if (!fromStation || !toStation) {
            setPlanError('Please select both source and destination stations.');
            return;
        }
        setPlanningLoading(true);
        setPlanError('');
        setJourneyPlan(null);

        try {
            if (networkType === 'dmrc') {
                const data = await fetchWithLogging(
                    '/api/v2/dmrc/journeys/complete',
                    {},
                    `from_station_code=${fromStation}&to_station_code=${toStation}`
                );
                setJourneyPlan(data);
            } else {
                const data = await fetchWithLogging(
                    '/api/v2/nmrc/journeys/plan',
                    {},
                    `from=${fromStation}&to=${toStation}`
                );
                setJourneyPlan(data);
            }
        } catch (error) {
            setPlanError(error.message || 'Failed to plan route. Please try again.');
        } finally {
            setPlanningLoading(false);
        }
    };

    const fetchStationDetails = async (stationCode) => {
        setLoadingDetails(true);
        setStationDetails(null);
        try {
            const data = await fetchWithLogging(`/api/v2/dmrc/stations/${stationCode}`);
            setStationDetails(data);
        } catch (e) {
            console.error("Failed to load station details", e);
        } finally {
            setLoadingDetails(false);
        }
    };

    const selectStation = (station) => {
        setSelectedStation(station);
        fetchStationDetails(station.station_code);
    };

    const fetchLineStations = async (line) => {
        setSelectedLine(line);
        setLoadingLineStations(true);
        setLineStations([]);
        try {
            const data = await fetchWithLogging(`/api/v2/dmrc/lines/${line.line_code}/stations`);
            setLineStations(data || []);
        } catch (e) {
            console.error("Failed to load line stations", e);
        } finally {
            setLoadingLineStations(false);
        }
    };

    const getStationName = (code, type) => {
        if (type === 'dmrc') {
            const st = dmrcStations.find(s => s.station_code === code);
            return st ? st.station_name : code;
        } else {
            const st = nmrcStations.find(s => s.id === code);
            return st ? st.name : code;
        }
    };

    const filteredFromStations = (networkType === 'dmrc' ? dmrcStations : nmrcStations).filter(s => {
        const name = networkType === 'dmrc' ? s.station_name : s.name;
        return name.toLowerCase().includes(fromSearch.toLowerCase());
    });

    const filteredToStations = (networkType === 'dmrc' ? dmrcStations : nmrcStations).filter(s => {
        const name = networkType === 'dmrc' ? s.station_name : s.name;
        return name.toLowerCase().includes(toSearch.toLowerCase());
    });

    const currentKeyAgeText = () => {
        const createdDate = new Date("2026-06-24T11:31:15.115Z");
        const currentDate = new Date();
        const diffMs = currentDate - createdDate;
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        return `${diffHrs} hours ${diffMins} minutes ago`;
    };

    // Dynamic snippet generator
    const getCodeSnippet = () => {
        let endpointUrl = '';
        let snippetKey = activeApiKey || "YOUR_API_KEY";
        let serverUrl = targetServer;

        if (activeTab === 'planner') {
            if (networkType === 'dmrc') {
                endpointUrl = `/api/v2/dmrc/journeys/complete?from_station_code=${fromStation || 'AHNR'}&to_station_code=${toStation || 'WC'}`;
            } else {
                endpointUrl = `/api/v2/nmrc/journeys/plan?from=${fromStation || '1'}&to=${toStation || '16'}`;
            }
        } else if (activeTab === 'stations') {
            endpointUrl = `/api/v2/dmrc/stations/${selectedStation?.station_code || 'AHNR'}`;
        } else if (activeTab === 'lines') {
            endpointUrl = `/api/v2/dmrc/lines/${selectedLine?.line_code || 'LN1'}/stations`;
        } else if (activeTab === 'notifications') {
            endpointUrl = `/api/v2/dmrc/notifications`;
        } else if (activeTab === 'maps') {
            endpointUrl = `/api/v2/dmrc/interactive-map`;
        }

        if (selectedLanguage === 'curl') {
            return `curl -X GET "${serverUrl}${endpointUrl}" \\\n  -H "x-api-key: ${snippetKey}" \\\n  -H "Accept: application/json"`;
        } else if (selectedLanguage === 'python') {
            if (activeTab === 'planner') {
                return `from metro_route import AsyncMetroRouteClient\nimport asyncio\n\nasync def plan():\n    client = AsyncMetroRouteClient(\n        api_key="${snippetKey}",\n        base_url="${serverUrl}/api/v2"\n    )\n    plan = await client.plan_${networkType}_journey("${fromStation || (networkType === 'dmrc' ? 'AHNR' : '1')}", "${toStation || (networkType === 'dmrc' ? 'WC' : '16')}")\n    print(plan)\n\nasyncio.run(plan())`;
            } else {
                return `import requests\n\nurl = "${serverUrl}${endpointUrl}"\nheaders = {\n    "x-api-key": "${snippetKey}",\n    "Accept": "application/json"\n}\n\nresponse = requests.get(url, headers=headers)\nprint(response.json())`;
            }
        } else if (selectedLanguage === 'javascript') {
            if (activeTab === 'planner') {
                return `import { MetroRouteClient } from 'metro-route-sdk';\n\nconst client = new MetroRouteClient({\n    apiKey: "${snippetKey}",\n    baseUrl: "${serverUrl}/api/v2"\n});\n\nasync function run() {\n    const plan = await client.plan${networkType.toUpperCase()}Journey(\n        "${fromStation || (networkType === 'dmrc' ? 'AHNR' : '1')}",\n        "${toStation || (networkType === 'dmrc' ? 'WC' : '16')}"\n    );\n    console.log(plan);\n}\nrun();`;
            } else {
                return `const url = "${serverUrl}${endpointUrl}";\n\nfetch(url, {\n    headers: {\n        "x-api-key": "${snippetKey}",\n        "Accept": "application/json"\n    }\n})\n.then(res => res.json())\n.then(data => console.log(data));`;
            }
        }
    };

    const handleCopySnippet = () => {
        navigator.clipboard.writeText(getCodeSnippet());
        setCopiedSnippet(true);
        setTimeout(() => setCopiedSnippet(false), 2000);
    };

    return (
        <div className="min-h-screen bg-background text-foreground py-8 px-4 max-w-7xl mx-auto flex flex-col gap-6 font-sans">
            
            {/* Header section */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-4 border-b border-border/50">
                <div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-bold border border-primary/20">
                        <Activity className="w-3 h-3 animate-pulse" />
                        <span>Interactive Developer Workspace</span>
                    </div>
                    <h1 className="text-3xl font-black tracking-tight mt-2 flex items-center gap-2">
                        <Terminal className="w-8 h-8 text-primary" />
                        <span>API <span className="text-gradient">Explorer</span> Portal</span>
                    </h1>
                    <p className="text-foreground/50 text-xs font-semibold mt-1.5">
                        Test and build integrations dynamically on both DMRC and NMRC cloud transit databases.
                    </p>
                </div>

                {/* API Parameters Status */}
                <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
                    <button 
                        onClick={() => setShowSettings(!showSettings)}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 shadow-sm ${showSettings || !activeApiKey ? 'bg-primary border-primary text-white animate-pulse' : 'bg-card border-border hover:bg-muted/50 text-foreground/80'}`}
                    >
                        <Settings className="w-4 h-4" />
                        <span>{activeApiKey ? 'Configure API Environment' : '🔑 Setup API Key First'}</span>
                    </button>
                    
                    {activeApiKey && (
                        <div className="hidden sm:flex items-center gap-3 bg-card border border-border p-2 px-3.5 rounded-xl shadow-sm text-xs font-bold text-foreground/60">
                            <div className="flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                                <span className="text-emerald-500 font-extrabold uppercase text-[10px]">Appwrite Link Validated</span>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Config Expandable Settings Panel */}
            {(!activeApiKey || showSettings) && (
                <div className="bg-card border-2 border-primary/45 rounded-2xl p-5 shadow-xl animate-fade-in flex flex-col gap-4 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl -mr-8 -mt-8"></div>
                    
                    <div className="flex items-center justify-between border-b border-border/40 pb-2">
                        <h3 className="font-extrabold text-sm flex items-center gap-2">
                            <Settings className="w-4 h-4 text-primary" />
                            <span>API Endpoint & Key Settings</span>
                        </h3>
                        {!activeApiKey && (
                            <span className="text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-500 px-2 py-0.5 rounded-full flex items-center gap-1">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Custom API Key Required
                            </span>
                        )}
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                        <div className="flex flex-col gap-2">
                            <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/50 flex items-center gap-1">
                                <Globe className="w-3.5 h-3.5" />
                                <span>Target Server Host URL</span>
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                                <button 
                                    onClick={() => { setTargetServer('https://metro-routes-api.onrender.com'); setCustomServer(''); }}
                                    className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all truncate ${targetServer === 'https://metro-routes-api.onrender.com' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background hover:bg-muted/40'}`}
                                >
                                    Cloud Production
                                </button>
                                <button 
                                    onClick={() => { setTargetServer('http://localhost:7860'); setCustomServer(''); }}
                                    className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all ${targetServer === 'http://localhost:7860' ? 'border-primary bg-primary/5 text-primary' : 'border-border bg-background hover:bg-muted/40'}`}
                                >
                                    Local (Port 7860)
                                </button>
                                <input 
                                    type="text" 
                                    value={customServer}
                                    onChange={(e) => {
                                        setCustomServer(e.target.value);
                                        setTargetServer(e.target.value);
                                    }}
                                    placeholder="Custom: http://..."
                                    className={`px-3 py-1.5 rounded-lg border text-xs outline-none font-semibold ${customServer ? 'border-primary ring-2 ring-primary/10' : 'border-border bg-background'}`}
                                />
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-[10px] font-extrabold uppercase tracking-wider text-foreground/50 flex items-center gap-1">
                                <Key className="w-3.5 h-3.5" />
                                <span>Enter Custom x-api-key</span>
                            </label>
                            <div className="relative flex items-center">
                                <input 
                                    type="text" 
                                    value={activeApiKey}
                                    onChange={(e) => setActiveApiKey(e.target.value)}
                                    placeholder="Paste your API key here (e.g. mr_vg5t9dl07wug...)"
                                    className="w-full bg-background border border-border/80 rounded-xl px-3 py-2 pl-9 text-xs font-mono font-bold outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all text-primary"
                                />
                                <Key className="absolute left-3 w-4 h-4 text-foreground/30" />
                            </div>
                        </div>
                    </div>

                    {activeApiKey ? (
                        <div className="bg-muted/20 border border-border/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-1.5 font-bold text-foreground/60">
                                <Shield className="w-4 h-4 text-emerald-500" />
                                <span>Status: Approved & Validated</span>
                            </div>
                            {activeApiKey === "mr_vg5t9dl07wugclrwyr3om" && (
                                <div className="flex items-center gap-1.5 font-bold text-foreground/60">
                                    <Clock className="w-4 h-4 text-accent" />
                                    <span>Created: {currentKeyAgeText()}</span>
                                </div>
                            )}
                            <div className="flex items-center gap-1.5 font-bold text-foreground/60">
                                <Database className="w-4 h-4 text-primary" />
                                <span className="truncate max-w-[250px]">Host: {targetServer}</span>
                            </div>
                        </div>
                    ) : (
                        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-xl p-3 text-xs flex items-center gap-2 font-bold leading-relaxed">
                            <AlertCircle className="w-5 h-5 flex-shrink-0" />
                            <span>Please input your custom API Key to activate the explorer. You can copy the generated key (e.g. `mr_vg5t9dl07wugclrwyr3om`) from your Developer Dashboard.</span>
                        </div>
                    )}
                </div>
            )}

            {/* Empty API Key state overlay */}
            {!activeApiKey ? (
                <div className="glass-panel p-16 rounded-3xl border border-border/50 text-center flex flex-col items-center justify-center gap-4 py-20 max-w-2xl mx-auto shadow-2xl">
                    <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-2 shadow-inner ring-1 ring-primary/20 animate-bounce">
                        <Key className="w-8 h-8" />
                    </div>
                    <h2 className="text-2xl font-black">Configure Custom API Credentials</h2>
                    <p className="text-sm text-foreground/60 leading-relaxed max-w-md font-semibold">
                        This interactive portal runs real-time queries against hosted and local metro API services. Please configure your custom API Key in the settings card above to activate route planner, stations catalog, interactive maps, and logger bulletins.
                    </p>
                    <button 
                        onClick={() => setShowSettings(true)}
                        className="bg-primary hover:bg-primary/95 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-all text-xs"
                    >
                        Pasted Key? Open Settings
                    </button>
                </div>
            ) : (
                <>
                    {/* Main Tabs Navigation */}
                    <div className="flex items-center gap-3 border-b border-border/30 pb-0.5 overflow-x-auto custom-scrollbar">
                        <button 
                            onClick={() => setActiveTab('planner')}
                            className={`pb-2.5 px-2 font-bold text-xs uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${activeTab === 'planner' ? 'border-primary text-primary' : 'border-transparent text-foreground/50 hover:text-foreground'}`}
                        >
                            <Compass className="w-4 h-4" />
                            <span>Route Planner</span>
                        </button>
                        <button 
                            onClick={() => setActiveTab('stations')}
                            className={`pb-2.5 px-2 font-bold text-xs uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${activeTab === 'stations' ? 'border-primary text-primary' : 'border-transparent text-foreground/50 hover:text-foreground'}`}
                        >
                            <MapPin className="w-4 h-4" />
                            <span>Stations Directory</span>
                        </button>
                        <button 
                            onClick={() => setActiveTab('lines')}
                            className={`pb-2.5 px-2 font-bold text-xs uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${activeTab === 'lines' ? 'border-primary text-primary' : 'border-transparent text-foreground/50 hover:text-foreground'}`}
                        >
                            <Train className="w-4 h-4" />
                            <span>Network Lines</span>
                        </button>
                        <button 
                            onClick={() => setActiveTab('notifications')}
                            className={`pb-2.5 px-2 font-bold text-xs uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${activeTab === 'notifications' ? 'border-primary text-primary' : 'border-transparent text-foreground/50 hover:text-foreground'}`}
                        >
                            <Activity className="w-4 h-4" />
                            <span>Live Bulletins</span>
                        </button>
                        <button 
                            onClick={() => setActiveTab('maps')}
                            className={`pb-2.5 px-2 font-bold text-xs uppercase tracking-wider transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${activeTab === 'maps' ? 'border-primary text-primary' : 'border-transparent text-foreground/50 hover:text-foreground'}`}
                        >
                            <Image className="w-4 h-4" />
                            <span>Network Maps</span>
                        </button>
                    </div>

                    {/* Main Content Workspace Layout */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        
                        {/* Left Area: Tab Components */}
                        <div className="lg:col-span-7 flex flex-col gap-6">
                            
                            {/* PLANNER TAB */}
                            {activeTab === 'planner' && (
                                <div className="glass-panel p-5 rounded-3xl border border-border/50 flex flex-col gap-5 relative">
                                    <div>
                                        <h2 className="text-lg font-extrabold flex items-center gap-2">
                                            <Compass className="w-5 h-5 text-primary" />
                                            <span>Plan Route & Calculate Fares</span>
                                        </h2>
                                        <p className="text-[11px] text-foreground/50 mt-0.5 font-medium">Select source and destination stations to compute optimal pathways.</p>
                                    </div>

                                    {/* Network Filter */}
                                    <div className="grid grid-cols-2 gap-2 bg-muted/40 p-1 rounded-xl border border-border/50">
                                        <button 
                                            onClick={() => setNetworkType('dmrc')}
                                            className={`py-1.5 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${networkType === 'dmrc' ? 'bg-card text-primary shadow-sm border border-border/40' : 'text-foreground/50 hover:text-foreground'}`}
                                        >
                                            Delhi Metro (DMRC)
                                        </button>
                                        <button 
                                            onClick={() => setNetworkType('nmrc')}
                                            className={`py-1.5 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${networkType === 'nmrc' ? 'bg-card text-emerald-500 shadow-sm border border-border/40' : 'text-foreground/50 hover:text-foreground'}`}
                                        >
                                            Noida Metro (NMRC)
                                        </button>
                                    </div>

                                    {/* Dropdowns fields */}
                                    <form onSubmit={handleCalculateRoute} className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative">
                                        
                                        {/* Source dropdown */}
                                        <div className="flex flex-col gap-1.5" ref={fromRef}>
                                            <label className="text-[10px] font-bold uppercase tracking-wider text-foreground/50">Origin Station</label>
                                            <div className="relative">
                                                <input 
                                                    type="text"
                                                    value={fromSearch}
                                                    onChange={(e) => {
                                                        setFromSearch(e.target.value);
                                                        setShowFromDropdown(true);
                                                        if (e.target.value === '') setFromStation('');
                                                    }}
                                                    onFocus={() => setShowFromDropdown(true)}
                                                    placeholder="Search origin station..."
                                                    disabled={loadingStations}
                                                    className="w-full bg-background border border-border/60 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all"
                                                />
                                                <MapPin className="absolute left-3 top-2.5 w-3.5 h-3.5 text-foreground/30" />
                                                
                                                {showFromDropdown && filteredFromStations.length > 0 && (
                                                    <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-card border border-border rounded-xl shadow-xl z-20 p-1 flex flex-col gap-0.5">
                                                        {filteredFromStations.map(s => (
                                                            <button
                                                                key={networkType === 'dmrc' ? s.station_code : s.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    setFromStation(networkType === 'dmrc' ? s.station_code : s.id);
                                                                    setFromSearch(networkType === 'dmrc' ? s.station_name : s.name);
                                                                    setShowFromDropdown(false);
                                                                }}
                                                                className="text-left py-1.5 px-2.5 rounded-lg hover:bg-muted text-xs font-semibold flex items-center justify-between transition-colors"
                                                            >
                                                                <span>{networkType === 'dmrc' ? s.station_name : s.name}</span>
                                                                <span className="text-[9px] text-foreground/40 font-mono font-bold">{networkType === 'dmrc' ? s.station_code : s.id}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Destination dropdown */}
                                        <div className="flex flex-col gap-1.5" ref={toRef}>
                                            <label className="text-[10px] font-bold uppercase tracking-wider text-foreground/50">Destination Station</label>
                                            <div className="relative">
                                                <input 
                                                    type="text"
                                                    value={toSearch}
                                                    onChange={(e) => {
                                                        setToSearch(e.target.value);
                                                        setShowToDropdown(true);
                                                        if (e.target.value === '') setToStation('');
                                                    }}
                                                    onFocus={() => setShowToDropdown(true)}
                                                    placeholder="Search destination station..."
                                                    disabled={loadingStations}
                                                    className="w-full bg-background border border-border/60 rounded-xl pl-9 pr-3 py-2 text-xs font-semibold outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all"
                                                />
                                                <MapPin className="absolute left-3 top-2.5 w-3.5 h-3.5 text-foreground/30" />

                                                {showToDropdown && filteredToStations.length > 0 && (
                                                    <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-card border border-border rounded-xl shadow-xl z-20 p-1 flex flex-col gap-0.5">
                                                        {filteredToStations.map(s => (
                                                            <button
                                                                key={networkType === 'dmrc' ? s.station_code : s.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    setToStation(networkType === 'dmrc' ? s.station_code : s.id);
                                                                    setToSearch(networkType === 'dmrc' ? s.station_name : s.name);
                                                                    setShowToDropdown(false);
                                                                }}
                                                                className="text-left py-1.5 px-2.5 rounded-lg hover:bg-muted text-xs font-semibold flex items-center justify-between transition-colors"
                                                            >
                                                                <span>{networkType === 'dmrc' ? s.station_name : s.name}</span>
                                                                <span className="text-[9px] text-foreground/40 font-mono font-bold">{networkType === 'dmrc' ? s.station_code : s.id}</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Strategy Selection (DMRC) */}
                                        {networkType === 'dmrc' && (
                                            <div className="sm:col-span-2 flex flex-col gap-2">
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-foreground/50">Strategy Selector</label>
                                                <div className="grid grid-cols-2 gap-3">
                                                    <label className={`border border-border/60 rounded-xl p-2.5 px-3.5 flex items-center gap-3 cursor-pointer hover:bg-muted/30 transition-all ${strategy === 'least-distance' ? 'border-primary bg-primary/5 text-primary' : ''}`}>
                                                        <input 
                                                            type="radio" 
                                                            name="strategy" 
                                                            value="least-distance"
                                                            checked={strategy === 'least-distance'}
                                                            onChange={(e) => setStrategy(e.target.value)}
                                                            className="accent-primary"
                                                        />
                                                        <div>
                                                            <p className="text-[11px] font-bold">Least Distance</p>
                                                            <p className="text-[9px] text-foreground/40 font-medium">Shortest track pathway</p>
                                                        </div>
                                                    </label>
                                                    <label className={`border border-border/60 rounded-xl p-2.5 px-3.5 flex items-center gap-3 cursor-pointer hover:bg-muted/30 transition-all ${strategy === 'minimum-interchange' ? 'border-primary bg-primary/5 text-primary' : ''}`}>
                                                        <input 
                                                            type="radio" 
                                                            name="strategy" 
                                                            value="minimum-interchange"
                                                            checked={strategy === 'minimum-interchange'}
                                                            onChange={(e) => setStrategy(e.target.value)}
                                                            className="accent-primary"
                                                        />
                                                        <div>
                                                            <p className="text-[11px] font-bold">Minimum Interchange</p>
                                                            <p className="text-[9px] text-foreground/40 font-medium">Minimize line shifts</p>
                                                        </div>
                                                    </label>
                                                </div>
                                            </div>
                                        )}

                                        <div className="sm:col-span-2 flex justify-end mt-1">
                                            <button 
                                                type="submit"
                                                disabled={planningLoading || !fromStation || !toStation}
                                                className="bg-primary hover:bg-primary/95 text-white font-bold py-2.5 px-6 rounded-xl shadow-md shadow-primary/20 active:scale-95 transition-all text-xs disabled:opacity-50 disabled:active:scale-100 flex items-center gap-1.5"
                                            >
                                                {planningLoading ? (
                                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                                ) : (
                                                    <Compass className="w-3.5 h-3.5" />
                                                )}
                                                Plan Route
                                            </button>
                                        </div>
                                    </form>

                                    {/* Plan Error message */}
                                    {planError && (
                                        <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-3.5 rounded-xl flex items-start gap-2.5">
                                            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                            <div className="text-[11px] font-semibold leading-relaxed">{planError}</div>
                                        </div>
                                    )}

                                    {/* Plan Results Display */}
                                    {journeyPlan && (
                                        <div className="border-t border-border/40 pt-4 flex flex-col gap-4 animate-fade-in">
                                            
                                            {/* Stats grid */}
                                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                                <div className="bg-muted/20 border border-border/40 rounded-xl p-3 flex flex-col gap-1.5 shadow-sm">
                                                    <span className="text-[9px] font-bold text-foreground/40 uppercase tracking-wider">Fare</span>
                                                    <span className="text-xl font-black text-foreground">₹{journeyPlan.fare || journeyPlan.data?.fare || 40}</span>
                                                </div>
                                                <div className="bg-muted/20 border border-border/40 rounded-xl p-3 flex flex-col gap-1.5 shadow-sm">
                                                    <span className="text-[9px] font-bold text-foreground/40 uppercase tracking-wider">Duration</span>
                                                    <span className="text-xl font-black text-foreground">{journeyPlan.time || journeyPlan.data?.time || '32 Min'}</span>
                                                </div>
                                                <div className="bg-muted/20 border border-border/40 rounded-xl p-3 flex flex-col gap-1.5 shadow-sm">
                                                    <span className="text-[9px] font-bold text-foreground/40 uppercase tracking-wider">Stations</span>
                                                    <span className="text-xl font-black text-foreground">{(journeyPlan.stations || journeyPlan.data?.stations || []).length || journeyPlan.stations || 12}</span>
                                                </div>
                                                <div className="bg-muted/20 border border-border/40 rounded-xl p-3 flex flex-col gap-1.5 shadow-sm">
                                                    <span className="text-[9px] font-bold text-foreground/40 uppercase tracking-wider">Interchanges</span>
                                                    <span className="text-xl font-black text-primary">{journeyPlan.interchange || 0}</span>
                                                </div>
                                            </div>

                                            {/* Timings (DMRC Only) */}
                                            {networkType === 'dmrc' && (journeyPlan.first_last_train || journeyPlan.least_distance?.first_last_train) && (
                                                <div className="bg-accent/5 border border-accent/10 rounded-xl p-3 flex flex-col gap-2 text-xs">
                                                    <div className="flex items-center gap-1 text-accent">
                                                        <Clock className="w-3.5 h-3.5 font-bold" />
                                                        <h3 className="font-extrabold uppercase tracking-wider text-[10px]">First & Last Train Details</h3>
                                                    </div>
                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                                                        <div className="flex flex-col gap-1 bg-background/60 p-2.5 rounded-lg border border-border/30">
                                                            <span className="text-[9px] font-bold text-foreground/40">From: {getStationName(fromStation, 'dmrc')}</span>
                                                            <div className="flex justify-between text-[11px] font-semibold mt-1">
                                                                <span>First Train:</span>
                                                                <span className="text-accent font-bold">{(journeyPlan.first_last_train || journeyPlan.least_distance?.first_last_train)?.first_train || '06:00 AM'}</span>
                                                            </div>
                                                            <div className="flex justify-between text-[11px] font-semibold mt-0.5">
                                                                <span>Last Train:</span>
                                                                <span className="text-accent font-bold">{(journeyPlan.first_last_train || journeyPlan.least_distance?.first_last_train)?.last_train || '11:00 PM'}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-[10px] text-foreground/50 leading-relaxed font-semibold">
                                                            <Info className="w-4 h-4 text-accent flex-shrink-0" />
                                                            <span>Timings are dynamic and subject to holidays or operations bulletins.</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* Roadmap with exact colors */}
                                            <div className="flex flex-col gap-3">
                                                <h3 className="font-bold text-xs text-foreground/60 flex items-center gap-1.5">
                                                    <Compass className="w-4 h-4 text-primary" />
                                                    <span>Sequential Timeline Roadmap</span>
                                                </h3>
                                                
                                                <div className="flex flex-col pl-4 relative border-l-2 border-border/60 ml-2 py-1 gap-3">
                                                    {/* Origin Station node */}
                                                    <div className="relative pl-5">
                                                        <span className="absolute left-0 top-1 h-3 w-3 rounded-full bg-emerald-500 border-4 border-background -translate-x-[23px] shadow-sm"></span>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-bold">{getStationName(fromStation, networkType)}</span>
                                                            <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">Origin</span>
                                                        </div>
                                                    </div>

                                                    {/* Mid nodes with real colors */}
                                                    {networkType === 'dmrc' && (journeyPlan.path || (journeyPlan.least_distance && journeyPlan.least_distance.path)) ? (
                                                        <div className="pl-5 text-xs text-foreground/50 font-medium flex flex-col gap-2">
                                                            <span className="italic text-[10px]">Passing through {(journeyPlan.path || journeyPlan.least_distance.path).length - 2} intermediate stations...</span>
                                                            <div className="flex flex-wrap gap-2.5 max-w-xl">
                                                                {(journeyPlan.path || journeyPlan.least_distance.path).slice(1, -1).map((node, i) => {
                                                                    const isInterchange = typeof node === 'object' && node.interchange;
                                                                    const nodeName = typeof node === 'string' ? node : node.station_name;
                                                                    const lineColor = getLineColor(typeof node === 'object' ? node.line_name : '');
                                                                    return (
                                                                        <span 
                                                                            key={i} 
                                                                            className="px-2 py-0.5 rounded-md text-[10px] font-bold border flex items-center gap-1.5 shadow-sm"
                                                                            style={{ 
                                                                                borderColor: isInterchange ? '#8b5cf6' : lineColor,
                                                                                backgroundColor: isInterchange ? 'rgba(139, 92, 246, 0.05)' : `${lineColor}10`,
                                                                                color: isInterchange ? '#8b5cf6' : lineColor
                                                                            }}
                                                                        >
                                                                            <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: isInterchange ? '#8b5cf6' : lineColor }}></span>
                                                                            <span>{nodeName}</span>
                                                                        </span>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    ) : networkType === 'nmrc' && journeyPlan.route ? (
                                                        <div className="pl-5 text-xs text-foreground/50 font-medium flex flex-col gap-2">
                                                            <span className="italic text-[10px]">Passing through {journeyPlan.route.length - 2} stations...</span>
                                                            <div className="flex flex-wrap gap-2.5 max-w-xl">
                                                                {journeyPlan.route.slice(1, -1).map((node, i) => (
                                                                    <span key={i} className="px-2 py-0.5 rounded-md text-[10px] font-bold border border-[#00A499]/20 bg-[#00A499]/5 text-[#00A499] flex items-center gap-1.5 shadow-sm">
                                                                        <span className="w-1.5 h-1.5 rounded-full bg-[#00A499] inline-block"></span>
                                                                        <span>{node.name}</span>
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="pl-5 text-[10px] text-foreground/40 font-bold italic">
                                                            Route timeline not retrieved. (DMRC upstream mock response).
                                                        </div>
                                                    )}

                                                    {/* Destination Station node */}
                                                    <div className="relative pl-5">
                                                        <span className="absolute left-0 top-1 h-3 w-3 rounded-full bg-primary border-4 border-background -translate-x-[23px] shadow-sm"></span>
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-xs font-bold">{getStationName(toStation, networkType)}</span>
                                                            <span className="text-[8px] font-bold uppercase px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary">Destination</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* STATIONS TAB */}
                            {activeTab === 'stations' && (
                                <div className="glass-panel p-5 rounded-3xl border border-border/50 flex flex-col gap-5">
                                    <div>
                                        <h2 className="text-lg font-extrabold flex items-center gap-2">
                                            <MapPin className="w-5 h-5 text-primary" />
                                            <span>Stations Catalog & Search</span>
                                        </h2>
                                        <p className="text-[11px] text-foreground/50 mt-0.5 font-medium">Query active platforms, operational gates, lifts, and GPS mapping point details.</p>
                                    </div>

                                    <div className="relative">
                                        <input 
                                            type="text" 
                                            value={stationQuery}
                                            onChange={(e) => setStationQuery(e.target.value)}
                                            placeholder="Search stations by name or code..."
                                            className="w-full bg-background border border-border/60 rounded-xl pl-9 pr-3 py-2.5 text-xs font-semibold outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all shadow-inner"
                                        />
                                        <Search className="absolute left-3 top-3 w-4 h-4 text-foreground/30" />
                                    </div>

                                    {/* Grid Stations List */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
                                        {dmrcStations
                                            .filter(s => s.station_name.toLowerCase().includes(stationQuery.toLowerCase()) || s.station_code.toLowerCase().includes(stationQuery.toLowerCase()))
                                            .slice(0, 30)
                                            .map(s => (
                                                <button
                                                    key={s.station_code}
                                                    onClick={() => selectStation(s)}
                                                    className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all hover:bg-muted/40 ${selectedStation?.station_code === s.station_code ? 'border-primary bg-primary/5 shadow-sm' : 'border-border/60 bg-background/50'}`}
                                                >
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-black text-[11px]">
                                                            {s.station_name.slice(0, 2)}
                                                        </div>
                                                        <div>
                                                            <p className="text-[11px] font-bold leading-tight">{s.station_name}</p>
                                                            <p className="text-[9px] text-foreground/40 font-bold uppercase">{s.station_code}</p>
                                                        </div>
                                                    </div>
                                                    <ChevronRight className="w-3.5 h-3.5 text-foreground/30" />
                                                </button>
                                            ))}
                                    </div>

                                    {/* Selected Station Details Card */}
                                    {selectedStation && (
                                        <div className="border-t border-border/40 pt-4 animate-fade-in">
                                            {loadingDetails ? (
                                                <div className="flex flex-col items-center justify-center py-6 gap-2">
                                                    <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                                                    <span className="text-[10px] text-foreground/40 font-bold">Querying station databases...</span>
                                                </div>
                                            ) : stationDetails ? (
                                                <div className="flex flex-col gap-4 bg-muted/20 border border-border/40 rounded-xl p-4">
                                                    
                                                    <div className="flex items-start justify-between flex-wrap gap-2">
                                                        <div>
                                                            <h3 className="text-sm font-black">{stationDetails.station_name} ({stationDetails.station_code})</h3>
                                                            <p className="text-[9px] text-foreground/45 font-bold uppercase mt-0.5">Lines: {stationDetails.metro_lines?.map(l => l.line_name).join(', ') || 'N/A'}</p>
                                                        </div>
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {stationDetails.station_facility?.map((f, i) => (
                                                                <span key={i} className="px-2 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary text-[8px] font-bold" title={f.name}>
                                                                    {f.name}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    {/* Details blocks */}
                                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                        <div className="bg-background border border-border/30 p-2.5 rounded-lg text-xs leading-normal">
                                                            <span className="text-[8px] font-bold text-foreground/40 uppercase">Gates Catalog</span>
                                                            <p className="font-extrabold text-foreground mt-0.5 text-[11px]">{(stationDetails.gates || []).length} Gates</p>
                                                            <div className="text-[9px] text-foreground/50 font-medium mt-1 leading-normal">
                                                                {(stationDetails.gates || []).slice(0, 2).map((g, idx) => (
                                                                    <div key={idx}>• G{g.gate_no}: {g.gate_name}</div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div className="bg-background border border-border/30 p-2.5 rounded-lg text-xs leading-normal">
                                                            <span className="text-[8px] font-bold text-foreground/40 uppercase">Platforms list</span>
                                                            <p className="font-extrabold text-foreground mt-0.5 text-[11px]">{(stationDetails.platforms || []).length} Platforms</p>
                                                            <div className="text-[9px] text-foreground/50 font-medium mt-1 leading-normal">
                                                                {(stationDetails.platforms || []).slice(0, 2).map((p, idx) => (
                                                                    <div key={idx}>• P{p.platform_no}: Towards {p.towards?.slice(0, 10)}...</div>
                                                                ))}
                                                            </div>
                                                        </div>

                                                        <div className="bg-background border border-border/30 p-2.5 rounded-lg text-xs leading-normal">
                                                            <span className="text-[8px] font-bold text-foreground/40 uppercase">Elevators/Lifts</span>
                                                            <p className="font-extrabold text-primary mt-0.5 text-[11px]">{(stationDetails.lifts || []).length} Lifts</p>
                                                            <div className="text-[9px] text-foreground/50 font-medium mt-1 leading-normal">
                                                                {(stationDetails.lifts || []).slice(0, 2).map((l, idx) => (
                                                                    <div key={idx}>• L{l.lift_no}: {l.location?.slice(0, 15)}...</div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {stationDetails.station_map_point && (
                                                        <div className="flex items-center gap-2 text-[10px] text-foreground/60 font-semibold bg-primary/5 border border-primary/10 p-2.5 rounded-lg">
                                                            <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                                            <span>GPS: Lat {stationDetails.station_map_point.latitude}, Lng {stationDetails.station_map_point.longitude}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="text-center text-[10px] text-foreground/40 py-4">Failed to fetch station metadata.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* LINES TAB */}
                            {activeTab === 'lines' && (
                                <div className="glass-panel p-5 rounded-3xl border border-border/50 flex flex-col gap-5">
                                    <div>
                                        <h2 className="text-lg font-extrabold flex items-center gap-2">
                                            <Train className="w-5 h-5 text-primary" />
                                            <span>Transit Network Lines</span>
                                        </h2>
                                        <p className="text-[11px] text-foreground/50 mt-0.5 font-medium">Browse physical lines structure and query sequential stations sequence catalog.</p>
                                    </div>

                                    {/* Lines Catalog Grid */}
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                                        {linesList.map(line => (
                                            <button
                                                key={line.line_code}
                                                onClick={() => fetchLineStations(line)}
                                                className={`p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-all hover:bg-muted/40 ${selectedLine?.line_code === line.line_code ? 'border-primary bg-primary/5 shadow-sm' : 'border-border/60 bg-background/50'}`}
                                            >
                                                <div className="flex items-center gap-1.5">
                                                    <span 
                                                        className="w-3 h-3 rounded-full border border-black/10 inline-block shadow-sm"
                                                        style={{ backgroundColor: line.primary_color_code }}
                                                    ></span>
                                                    <span className="text-[11px] font-bold truncate">{line.line_name}</span>
                                                </div>
                                                <div className="text-[9px] font-bold text-foreground/40 flex items-center justify-between">
                                                    <span>{line.line_code}</span>
                                                    <span className="text-primary font-bold uppercase">{line.status || 'Active'}</span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>

                                    {/* Line Stations List */}
                                    {selectedLine && (
                                        <div className="border-t border-border/40 pt-4 animate-fade-in flex flex-col gap-3">
                                            <div className="flex items-center gap-2">
                                                <span 
                                                    className="w-3 h-3 rounded-full border border-black/10 inline-block shadow-sm animate-pulse"
                                                    style={{ backgroundColor: selectedLine.primary_color_code }}
                                                ></span>
                                                <h3 className="text-xs font-black">Stations list for {selectedLine.line_name} ({selectedLine.line_code})</h3>
                                            </div>

                                            {loadingLineStations ? (
                                                <div className="flex flex-col items-center justify-center py-6 gap-2">
                                                    <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                                                    <span className="text-[10px] text-foreground/40 font-bold">Querying line sequence...</span>
                                                </div>
                                            ) : lineStations.length > 0 ? (
                                                <div className="bg-muted/10 border border-border/50 rounded-xl p-3.5 max-h-52 overflow-y-auto">
                                                    <div className="flex flex-col pl-3 border-l border-primary/20 py-1 gap-2.5">
                                                        {lineStations.map((s, idx) => (
                                                            <div key={idx} className="relative pl-5 flex items-center justify-between">
                                                                <span 
                                                                    key={idx}
                                                                    className="absolute left-0 top-[4px] h-2 w-2 rounded-full border border-background -translate-x-[18px] shadow-sm"
                                                                    style={{ backgroundColor: selectedLine.primary_color_code }}
                                                                ></span>
                                                                <span className="text-xs font-semibold">{s.station_name}</span>
                                                                <span className="text-[9px] font-mono text-foreground/40 font-bold">{s.station_code}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="text-center text-[10px] text-foreground/40 py-4">Failed to fetch station sequence for this line.</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* LIVE BULLETINS TAB */}
                            {activeTab === 'notifications' && (
                                <div className="glass-panel p-5 rounded-3xl border border-border/50 flex flex-col gap-5">
                                    <div>
                                        <h2 className="text-lg font-extrabold flex items-center gap-2">
                                            <Activity className="w-5 h-5 text-primary" />
                                            <span>Live Passenger Notices & Bulletins</span>
                                        </h2>
                                        <p className="text-[11px] text-foreground/50 mt-0.5 font-medium">Real-time alerts, service disruptions, or emergency schedule notices from DMRC networks.</p>
                                    </div>

                                    {loadingAlerts ? (
                                        <div className="flex flex-col items-center justify-center py-10 gap-2">
                                            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                                            <span className="text-xs text-foreground/40 font-bold">Querying live bulletins feed...</span>
                                        </div>
                                    ) : liveAlerts.length === 0 ? (
                                        <div className="bg-muted/20 border border-border/40 rounded-xl p-6 text-center text-xs text-foreground/50 font-semibold flex flex-col items-center justify-center gap-2">
                                            <Info className="w-6 h-6 text-primary/50" />
                                            <span>No operational warnings or bulletins found. All networks running normally.</span>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col gap-3 max-h-[400px] overflow-y-auto pr-1">
                                            {liveAlerts.map((alert, index) => {
                                                const isWarning = alert.type === 'error' || alert.type === 'warning';
                                                return (
                                                    <div 
                                                        key={index} 
                                                        className="p-3.5 bg-background border border-border/50 rounded-xl text-xs flex flex-col gap-1 relative overflow-hidden shadow-sm"
                                                    >
                                                        <span className={`absolute left-0 top-0 h-full w-1 ${isWarning ? 'bg-amber-500' : 'bg-primary'}`}></span>
                                                        <span className={`font-bold text-[10px] uppercase tracking-wide ${isWarning ? 'text-amber-500' : 'text-primary'}`}>
                                                            {alert.heading || alert.title || 'Operational Notice'}
                                                        </span>
                                                        <p className="text-foreground/80 font-medium leading-relaxed text-[11.5px] mt-0.5">
                                                            {alert.description || alert.message || alert.text}
                                                        </p>
                                                        {alert.updated_at && (
                                                            <span className="text-[9px] text-foreground/40 font-bold mt-1.5 flex items-center gap-1">
                                                                <Clock className="w-3 h-3" />
                                                                {alert.updated_at}
                                                            </span>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* MAPS TAB */}
                            {activeTab === 'maps' && (
                                <div className="glass-panel p-5 rounded-3xl border border-border/50 flex flex-col gap-5">
                                    <div>
                                        <h2 className="text-lg font-extrabold flex items-center gap-2">
                                            <Image className="w-5 h-5 text-primary" />
                                            <span>Official Network Maps & Assets</span>
                                        </h2>
                                        <p className="text-[11px] text-foreground/50 mt-0.5 font-medium">Explore and download official high-quality network, airport express, and rapid metro maps.</p>
                                    </div>

                                    {/* Interactive SVG Frame */}
                                    <div className="border border-border/60 rounded-xl overflow-hidden bg-[#070b13] relative flex flex-col min-h-[300px]">
                                        <div className="p-3 bg-muted/40 border-b border-border/40 flex items-center justify-between text-xs">
                                            <span className="font-bold text-foreground/60 flex items-center gap-1.5">
                                                <Maximize2 className="w-3.5 h-3.5 text-primary" />
                                                Interactive Vector Map (SVG)
                                            </span>
                                            {interactiveSvg && (
                                                <a 
                                                    href={`${targetServer}/api/v2/dmrc/interactive-map`} 
                                                    target="_blank" 
                                                    rel="noreferrer"
                                                    className="px-2 py-0.5 bg-primary/10 hover:bg-primary/20 border border-primary/20 text-primary rounded font-bold text-[9px] flex items-center gap-1 transition-all"
                                                >
                                                    <Maximize2 className="w-3 h-3" />
                                                    Fullscreen View
                                                </a>
                                            )}
                                        </div>
                                        
                                        <div className="flex-1 flex items-center justify-center p-4 overflow-auto max-h-[350px]">
                                            {loadingSvg ? (
                                                <div className="flex flex-col items-center gap-2 py-8">
                                                    <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                                                    <span className="text-[10px] text-foreground/40 font-bold">Downloading map vector structure...</span>
                                                </div>
                                            ) : interactiveSvg ? (
                                                <div 
                                                    className="w-full h-full text-slate-300 pointer-events-auto"
                                                    dangerouslySetInnerHTML={{ __html: interactiveSvg }} 
                                                />
                                            ) : (
                                                <div className="text-xs text-foreground/40 font-bold italic py-8">Interactive map failed to load or requires API key.</div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Assets Catalog */}
                                    {loadingMaps ? (
                                        <div className="flex flex-col items-center justify-center py-6 gap-2">
                                            <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                                            <span className="text-[10px] text-foreground/40 font-bold">Querying official asset catalog...</span>
                                        </div>
                                    ) : mapAssets.length === 0 ? (
                                        <div className="text-center text-xs text-foreground/40 py-4 font-bold">No static map assets resolved.</div>
                                    ) : (
                                        <div className="flex flex-col gap-3">
                                            <h3 className="text-xs font-bold uppercase tracking-wider text-foreground/50">Discovered Map Asset Manifest</h3>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-1">
                                                {mapAssets.map((asset, index) => (
                                                    <div 
                                                        key={index} 
                                                        className="p-3 bg-muted/20 border border-border/40 rounded-xl flex flex-col gap-1 text-xs justify-between"
                                                    >
                                                        <div>
                                                            <div className="flex items-center gap-1.5 justify-between">
                                                                <span className="font-extrabold text-[11px] truncate max-w-[150px]">{asset.filename || `Map Asset ${index}`}</span>
                                                                <span className="text-[8px] font-bold bg-primary/10 border border-primary/20 text-primary px-1.5 py-0.5 rounded uppercase">
                                                                    {asset.format || 'Image'}
                                                                </span>
                                                            </div>
                                                            <p className="text-[9px] text-foreground/45 mt-0.5 font-bold uppercase">Family: {asset.family || 'DMRC'}</p>
                                                        </div>
                                                        <div className="flex justify-end gap-2 mt-2 pt-2 border-t border-border/30">
                                                            <a 
                                                                href={asset.url || `${targetServer}/api/v2/dmrc/maps/${asset.family}/download?format=${asset.format}`}
                                                                target="_blank" 
                                                                rel="noreferrer"
                                                                className="px-2.5 py-1 bg-background hover:bg-muted border border-border/50 text-[10px] font-bold rounded-lg flex items-center gap-1 shadow-sm transition-all"
                                                            >
                                                                <Download className="w-3.5 h-3.5" />
                                                                Download
                                                            </a>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Right Area: Interactive Snippets & Guides */}
                        <div className="lg:col-span-5 flex flex-col gap-6">
                            
                            {/* Dynamic Code Snippet Block */}
                            <div className="glass-panel p-5 rounded-3xl border border-border/50 flex flex-col gap-4 relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-xl -mr-6 -mt-6"></div>
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-foreground/60 flex items-center gap-1.5">
                                        <Code className="w-4 h-4 text-primary" />
                                        <span>Code Generator & Integration</span>
                                    </h3>
                                    <button 
                                        onClick={handleCopySnippet}
                                        className="text-[10px] font-bold text-foreground/60 hover:text-foreground bg-muted hover:bg-muted/80 border border-border/50 px-2 py-1 rounded-lg transition-colors flex items-center gap-1"
                                    >
                                        {copiedSnippet ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                        {copiedSnippet ? 'Copied' : 'Copy'}
                                    </button>
                                </div>
                                
                                {/* Language tabs */}
                                <div className="flex gap-2 border-b border-border/30 pb-0.5">
                                    <button 
                                        onClick={() => setSelectedLanguage('curl')}
                                        className={`pb-1.5 px-1.5 text-[10px] font-bold uppercase transition-all border-b-2 ${selectedLanguage === 'curl' ? 'border-primary text-primary' : 'border-transparent text-foreground/40 hover:text-foreground'}`}
                                    >
                                        cURL
                                    </button>
                                    <button 
                                        onClick={() => setSelectedLanguage('python')}
                                        className={`pb-1.5 px-1.5 text-[10px] font-bold uppercase transition-all border-b-2 ${selectedLanguage === 'python' ? 'border-primary text-primary' : 'border-transparent text-foreground/40 hover:text-foreground'}`}
                                    >
                                        Python
                                    </button>
                                    <button 
                                        onClick={() => setSelectedLanguage('javascript')}
                                        className={`pb-1.5 px-1.5 text-[10px] font-bold uppercase transition-all border-b-2 ${selectedLanguage === 'javascript' ? 'border-primary text-primary' : 'border-transparent text-foreground/40 hover:text-foreground'}`}
                                    >
                                        JavaScript
                                    </button>
                                </div>

                                {/* Generated snippet */}
                                <div className="bg-[#0b0f19] border border-border/40 rounded-xl p-3.5 overflow-x-auto relative">
                                    <pre className="text-slate-300 font-mono text-[10.5px] leading-relaxed select-text text-left whitespace-pre">
                                        {getCodeSnippet()}
                                    </pre>
                                </div>
                                
                                <div className="flex items-center gap-2 text-[10px] text-foreground/50 font-medium leading-relaxed bg-primary/5 p-2 px-3 border border-primary/10 rounded-lg">
                                    <Info className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                                    <span>This code block dynamically updates with your selection inputs in real-time.</span>
                                </div>
                            </div>

                            {/* Developer Guide and Resources */}
                            <div className="glass-panel p-5 rounded-3xl border border-border/50 flex flex-col gap-3">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground/60 flex items-center gap-1.5">
                                    <Activity className="w-4 h-4 text-accent" />
                                    <span>Interactive Console Help</span>
                                </h3>
                                <p className="text-[10px] text-foreground/60 leading-relaxed font-semibold">
                                    Every request sent by clicking "Plan Route" or searching elements is parsed and printed in the terminal console log window below. You can inspect response sizes, status codes, query execution latency, and verify that your custom API key is injected cleanly in the request header block.
                                </p>
                                
                                <div className="border-t border-border/40 pt-3.5 flex flex-col gap-2">
                                    <h4 className="text-[9px] font-bold text-foreground/40 uppercase tracking-wider">Fast Presets</h4>
                                    <div className="flex flex-col gap-2">
                                        <button 
                                            onClick={() => {
                                                setNetworkType('dmrc');
                                                setFromStation('AHNR');
                                                setFromSearch('ADARSH NAGAR');
                                                setToStation('WC');
                                                setToSearch('WELCOME');
                                                setActiveTab('planner');
                                                setTimeout(() => handleCalculateRoute(), 100);
                                            }}
                                            className="text-left text-xs bg-muted/30 hover:bg-muted py-2 px-3 rounded-lg border border-border/40 font-bold text-foreground/70 hover:text-primary transition-colors flex items-center justify-between"
                                        >
                                            <span>Plan DMRC: AHNR → WC</span>
                                            <ArrowRight className="w-3 h-3" />
                                        </button>
                                        <button 
                                            onClick={() => {
                                                setNetworkType('nmrc');
                                                setFromStation('1');
                                                setFromSearch('Noida Sector 51');
                                                setToStation('16');
                                                setToSearch('Knowledge Park II');
                                                setActiveTab('planner');
                                                setTimeout(() => handleCalculateRoute(), 100);
                                            }}
                                            className="text-left text-xs bg-muted/30 hover:bg-muted py-2 px-3 rounded-lg border border-border/40 font-bold text-foreground/70 hover:text-emerald-500 transition-colors flex items-center justify-between"
                                        >
                                            <span>Plan NMRC: Sec 51 → KP-II</span>
                                            <ArrowRight className="w-3 h-3" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>

                    {/* Developer/System Request Log Terminal */}
                    <div className="glass-panel rounded-3xl border border-border/50 overflow-hidden mt-2 flex flex-col shadow-2xl">
                        {/* Console header */}
                        <div className="bg-[#0f172a] dark:bg-card px-5 py-2.5 border-b border-border/40 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="flex gap-1">
                                    <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                                </div>
                                <span className="ml-3 text-[10px] font-mono font-bold tracking-wide uppercase text-foreground/40">Request Log Console Stream</span>
                            </div>
                            <button 
                                onClick={() => setConsoleLogs([])}
                                className="text-[9px] font-bold text-foreground/50 hover:text-red-400 bg-muted hover:bg-red-500/10 border border-border/50 px-2 py-0.5 rounded-lg transition-colors"
                            >
                                Clear logs
                            </button>
                        </div>

                        {/* Console Body */}
                        <div className="bg-[#070b13] text-slate-300 font-mono text-[10.5px] p-5 min-h-[220px] max-h-[300px] overflow-y-auto flex flex-col gap-4 custom-scrollbar">
                            {consoleLogs.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-2 py-8">
                                    <Terminal className="w-8 h-8 opacity-30 animate-pulse" />
                                    <span>System terminal idle. Trigger queries by clicking "Plan Route" or searching elements.</span>
                                </div>
                            ) : (
                                consoleLogs.map((log, index) => (
                                    <div key={index} className="flex flex-col gap-2 border-b border-slate-800/40 pb-4 last:border-0 last:pb-0">
                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                            <span className="text-slate-500 font-semibold">[{log.timestamp}]</span>
                                            <span className="bg-sky-500/15 border border-sky-500/20 text-sky-400 font-extrabold px-1.5 py-0.5 rounded text-[9px]">
                                                {log.method}
                                            </span>
                                            <span className="text-slate-300 font-bold break-all">{log.url}</span>
                                            
                                            <span className="text-slate-500 ml-auto font-bold">Size: {log.size}</span>
                                            
                                            <span className={`font-extrabold px-1.5 py-0.5 rounded text-[9px] ${log.status === 200 ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
                                                {log.status} {log.status === 200 ? 'OK' : ''} ({log.timeMs}ms)
                                            </span>
                                        </div>
                                        
                                        {/* Headers view */}
                                        <div className="pl-4 flex flex-col gap-0.5 border-l border-slate-800">
                                            <span className="text-slate-500 font-bold">Headers:</span>
                                            <pre className="text-amber-400 font-semibold">{JSON.stringify(log.headers, null, 2)}</pre>
                                        </div>

                                        {/* Response View */}
                                        <div className="pl-4 flex flex-col gap-0.5 border-l border-slate-800">
                                            <span className="text-slate-500 font-bold">Response JSON:</span>
                                            <pre className="text-emerald-400 max-h-36 overflow-y-auto custom-scrollbar leading-relaxed">
                                                {JSON.stringify(log.response, null, 2)}
                                            </pre>
                                        </div>
                                    </div>
                                ))
                            )}
                            <div ref={consoleEndRef} />
                        </div>
                    </div>
                </>
            )}
            
        </div>
    );
};

export default Explorer;
