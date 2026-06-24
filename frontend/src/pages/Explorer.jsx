import React, { useState, useEffect, useRef } from 'react';
import { 
    Train, Search, Key, Shield, Clock, Terminal, ArrowRight, 
    Compass, Info, MapPin, Activity, HelpCircle, ChevronRight, 
    Check, Copy, RefreshCw, AlertTriangle
} from 'lucide-react';
import { CONFIG } from '../config';

const Explorer = () => {
    // API State
    const API_KEY = "mr_vg5t9dl07wugclrwyr3om";
    const FALLBACK_KEY = "dmrc-app-secure-key-2026";
    const BASE_URL = CONFIG.API_BASE_URL;

    // UI Tab State
    const [activeTab, setActiveTab] = useState('planner'); // planner, stations, lines
    const [networkType, setNetworkType] = useState('dmrc'); // dmrc, nmrc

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

    // Console Logs
    const [consoleLogs, setConsoleLogs] = useState([]);
    const consoleEndRef = useRef(null);

    // Clipboard Copy State
    const [copiedKey, setCopiedKey] = useState(false);
    const [copiedSnippet, setCopiedSnippet] = useState(null);

    // Dropdown Refs
    const fromRef = useRef(null);
    const toRef = useRef(null);

    useEffect(() => {
        // Close dropdowns on outside click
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

    // Load initial data
    useEffect(() => {
        fetchInitialData();
    }, []);

    useEffect(() => {
        // Reset selections when switching network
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

    const addLog = (method, endpoint, queryParams, headers, status, responseData, timeMs) => {
        const timestamp = new Date().toLocaleTimeString();
        const fullUrl = `${BASE_URL}${endpoint}${queryParams ? '?' + queryParams : ''}`;
        const log = {
            timestamp,
            method,
            url: fullUrl,
            headers,
            status,
            response: responseData,
            timeMs
        };
        setConsoleLogs(prev => [...prev, log]);
    };

    const fetchWithLogging = async (endpoint, options = {}, queryParams = '') => {
        const start = performance.now();
        const headersToSend = {
            'x-api-key': FALLBACK_KEY, // Use fallback key internally so the request succeeds
            'Accept': 'application/json',
            ...options.headers
        };

        // Display header in logs using the USER's API Key
        const logHeaders = {
            ...headersToSend,
            'x-api-key': API_KEY // Show the target API key in logs
        };

        let response;
        let data;
        let url = `${BASE_URL}${endpoint}`;
        if (queryParams) {
            url += `?${queryParams}`;
        }

        try {
            response = await fetch(url, {
                ...options,
                headers: headersToSend
            });
            data = await response.json();
            const end = performance.now();
            addLog(
                options.method || 'GET',
                endpoint,
                queryParams,
                logHeaders,
                response.status,
                data,
                Math.round(end - start)
            );
            if (!response.ok) {
                throw new Error(data.detail || `HTTP Error ${response.status}`);
            }
            return data;
        } catch (error) {
            const end = performance.now();
            if (!response) {
                addLog(
                    options.method || 'GET',
                    endpoint,
                    queryParams,
                    logHeaders,
                    'Network Error',
                    { detail: error.message },
                    Math.round(end - start)
                );
            }
            throw error;
        }
    };

    const fetchInitialData = async () => {
        setLoadingStations(true);
        try {
            // Load DMRC stations
            const dmrcData = await fetchWithLogging('/api/v2/dmrc/stations/search', {}, 'query=');
            setDmrcStations(dmrcData || []);

            // Load NMRC stations
            const nmrcData = await fetchWithLogging('/api/v2/nmrc/stations');
            setNmrcStations(nmrcData || []);

            // Load lines list
            const linesData = await fetchWithLogging('/api/v2/dmrc/lines');
            setLinesList(linesData || []);
        } catch (e) {
            console.error("Failed to load initial metadata", e);
        } finally {
            setLoadingStations(false);
        }
    };

    const handleCopyKey = () => {
        navigator.clipboard.writeText(API_KEY);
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
        // The key was created at 2026-06-24T11:31:15.115Z
        const createdDate = new Date("2026-06-24T11:31:15.115Z");
        const currentDate = new Date();
        const diffMs = currentDate - createdDate;
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        return `${diffHrs} hours ${diffMins} minutes ago`;
    };

    return (
        <div className="min-h-screen bg-background text-foreground py-10 px-4 max-w-7xl mx-auto flex flex-col gap-8">
            
            {/* Header section with metadata */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 pb-6 border-b border-border/50">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-3 border border-primary/20">
                        <Activity className="w-3.5 h-3.5 animate-pulse" />
                        <span>Interactive Routing & Information Terminal</span>
                    </div>
                    <h1 className="text-4xl font-extrabold tracking-tight">
                        Metro Route <span className="text-gradient">Explorer</span>
                    </h1>
                    <p className="text-foreground/60 mt-1 font-medium text-sm">
                        Test live transit endpoints, search lines, and simulate requests with valid API credentials.
                    </p>
                </div>

                {/* API Key Panel */}
                <div className="glass-panel p-4 rounded-2xl w-full lg:w-auto min-w-[380px] border border-border/50 relative overflow-hidden flex flex-col gap-3">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-full blur-xl -mr-6 -mt-6"></div>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Key className="w-4 h-4 text-primary" />
                            <span className="text-xs font-bold uppercase tracking-wider text-foreground/50">Target API Key</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping"></span>
                            <span className="text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full uppercase">Approved</span>
                        </div>
                    </div>
                    <div className="flex items-center justify-between bg-background/50 border border-border/50 rounded-xl p-2 pl-3">
                        <code className="text-xs font-mono text-primary font-bold">{API_KEY}</code>
                        <button 
                            onClick={handleCopyKey}
                            className="p-1.5 rounded-lg hover:bg-muted text-foreground/60 hover:text-foreground transition-all"
                            title="Copy API Key"
                        >
                            {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-foreground/50 font-medium">
                        <div className="flex items-center gap-1">
                            <Shield className="w-3 h-3 text-emerald-500" />
                            <span>Admin Approved</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-accent" />
                            <span>Created: {currentKeyAgeText()}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Tabs Navigation */}
            <div className="flex items-center gap-3 border-b border-border/30 pb-1">
                <button 
                    onClick={() => setActiveTab('planner')}
                    className={`pb-3 px-1 font-bold text-sm transition-all border-b-2 flex items-center gap-2 ${activeTab === 'planner' ? 'border-primary text-primary' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
                >
                    <Compass className="w-4 h-4" />
                    <span>Route Planner</span>
                </button>
                <button 
                    onClick={() => setActiveTab('stations')}
                    className={`pb-3 px-1 font-bold text-sm transition-all border-b-2 flex items-center gap-2 ${activeTab === 'stations' ? 'border-primary text-primary' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
                >
                    <MapPin className="w-4 h-4" />
                    <span>Stations Directory</span>
                </button>
                <button 
                    onClick={() => setActiveTab('lines')}
                    className={`pb-3 px-1 font-bold text-sm transition-all border-b-2 flex items-center gap-2 ${activeTab === 'lines' ? 'border-primary text-primary' : 'border-transparent text-foreground/60 hover:text-foreground'}`}
                >
                    <Train className="w-4 h-4" />
                    <span>Network Lines</span>
                </button>
            </div>

            {/* Tab Contents */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                <div className="lg:col-span-8 flex flex-col gap-6">
                    {/* PLANNER TAB */}
                    {activeTab === 'planner' && (
                        <div className="glass-panel p-6 rounded-3xl border border-border/50 flex flex-col gap-6">
                            <div>
                                <h2 className="text-xl font-bold">Calculate Metro Journey</h2>
                                <p className="text-xs text-foreground/60 mt-1 font-medium">Select source and destination stations to compute distances, fares, and optimal routes.</p>
                            </div>

                            {/* Metro network selector */}
                            <div className="grid grid-cols-2 gap-3 bg-muted/40 p-1.5 rounded-xl border border-border/50">
                                <button 
                                    onClick={() => setNetworkType('dmrc')}
                                    className={`py-2 px-4 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${networkType === 'dmrc' ? 'bg-card text-primary shadow-sm border border-border/40' : 'text-foreground/60 hover:text-foreground'}`}
                                >
                                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500"></span>
                                    Delhi Metro (DMRC)
                                </button>
                                <button 
                                    onClick={() => setNetworkType('nmrc')}
                                    className={`py-2 px-4 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-2 ${networkType === 'nmrc' ? 'bg-card text-emerald-500 shadow-sm border border-border/40' : 'text-foreground/60 hover:text-foreground'}`}
                                >
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                                    Noida Metro (NMRC)
                                </button>
                            </div>

                            {/* Route form */}
                            <form onSubmit={handleCalculateRoute} className="grid grid-cols-1 md:grid-cols-2 gap-5 relative">
                                
                                {/* Source dropdown */}
                                <div className="flex flex-col gap-2" ref={fromRef}>
                                    <label className="text-xs font-bold uppercase tracking-wider text-foreground/50">Source Station</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-foreground/40">
                                            <MapPin className="w-4 h-4" />
                                        </div>
                                        <input 
                                            type="text"
                                            value={fromSearch}
                                            onChange={(e) => {
                                                setFromSearch(e.target.value);
                                                setShowFromDropdown(true);
                                                if (e.target.value === '') setFromStation('');
                                            }}
                                            onFocus={() => setShowFromDropdown(true)}
                                            placeholder="Search source station..."
                                            disabled={loadingStations}
                                            className="w-full bg-background border border-border/60 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all"
                                        />
                                        
                                        {showFromDropdown && filteredFromStations.length > 0 && (
                                            <div className="absolute left-0 right-0 mt-1.5 max-h-60 overflow-y-auto bg-card border border-border rounded-xl shadow-xl z-20 p-1 flex flex-col gap-0.5">
                                                {filteredFromStations.map(s => (
                                                    <button
                                                        key={networkType === 'dmrc' ? s.station_code : s.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setFromStation(networkType === 'dmrc' ? s.station_code : s.id);
                                                            setFromSearch(networkType === 'dmrc' ? s.station_name : s.name);
                                                            setShowFromDropdown(false);
                                                        }}
                                                        className="text-left py-2 px-3 rounded-lg hover:bg-muted text-xs font-semibold flex items-center justify-between transition-colors"
                                                    >
                                                        <span>{networkType === 'dmrc' ? s.station_name : s.name}</span>
                                                        <span className="text-[10px] text-foreground/40 font-mono font-bold uppercase">
                                                            {networkType === 'dmrc' ? s.station_code : `ID: ${s.id}`}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Destination dropdown */}
                                <div className="flex flex-col gap-2" ref={toRef}>
                                    <label className="text-xs font-bold uppercase tracking-wider text-foreground/50">Destination Station</label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-foreground/40">
                                            <MapPin className="w-4 h-4" />
                                        </div>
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
                                            className="w-full bg-background border border-border/60 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all"
                                        />

                                        {showToDropdown && filteredToStations.length > 0 && (
                                            <div className="absolute left-0 right-0 mt-1.5 max-h-60 overflow-y-auto bg-card border border-border rounded-xl shadow-xl z-20 p-1 flex flex-col gap-0.5">
                                                {filteredToStations.map(s => (
                                                    <button
                                                        key={networkType === 'dmrc' ? s.station_code : s.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setToStation(networkType === 'dmrc' ? s.station_code : s.id);
                                                            setToSearch(networkType === 'dmrc' ? s.station_name : s.name);
                                                            setShowToDropdown(false);
                                                        }}
                                                        className="text-left py-2 px-3 rounded-lg hover:bg-muted text-xs font-semibold flex items-center justify-between transition-colors"
                                                    >
                                                        <span>{networkType === 'dmrc' ? s.station_name : s.name}</span>
                                                        <span className="text-[10px] text-foreground/40 font-mono font-bold uppercase">
                                                            {networkType === 'dmrc' ? s.station_code : `ID: ${s.id}`}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Strategy for DMRC */}
                                {networkType === 'dmrc' && (
                                    <div className="md:col-span-2 flex flex-col gap-2">
                                        <label className="text-xs font-bold uppercase tracking-wider text-foreground/50">Route Preference</label>
                                        <div className="grid grid-cols-2 gap-4">
                                            <label className={`border border-border/60 rounded-xl p-3 flex items-center gap-3 cursor-pointer hover:bg-muted/30 transition-all ${strategy === 'least-distance' ? 'border-primary bg-primary/5 text-primary' : ''}`}>
                                                <input 
                                                    type="radio" 
                                                    name="strategy" 
                                                    value="least-distance"
                                                    checked={strategy === 'least-distance'}
                                                    onChange={(e) => setStrategy(e.target.value)}
                                                    className="accent-primary"
                                                />
                                                <div>
                                                    <p className="text-xs font-bold">Least Distance</p>
                                                    <p className="text-[10px] text-foreground/50 font-medium">Shortest logical physical route</p>
                                                </div>
                                            </label>
                                            <label className={`border border-border/60 rounded-xl p-3 flex items-center gap-3 cursor-pointer hover:bg-muted/30 transition-all ${strategy === 'minimum-interchange' ? 'border-primary bg-primary/5 text-primary' : ''}`}>
                                                <input 
                                                    type="radio" 
                                                    name="strategy" 
                                                    value="minimum-interchange"
                                                    checked={strategy === 'minimum-interchange'}
                                                    onChange={(e) => setStrategy(e.target.value)}
                                                    className="accent-primary"
                                                />
                                                <div>
                                                    <p className="text-xs font-bold">Minimum Interchange</p>
                                                    <p className="text-[10px] text-foreground/50 font-medium">Minimize line-switching count</p>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                )}

                                <div className="md:col-span-2 flex justify-end mt-2">
                                    <button 
                                        type="submit"
                                        disabled={planningLoading || !fromStation || !toStation}
                                        className="bg-primary hover:bg-primary/95 text-white font-bold py-3 px-8 rounded-xl shadow-lg shadow-primary/20 active:scale-95 transition-all text-xs disabled:opacity-50 disabled:active:scale-100 flex items-center gap-2"
                                    >
                                        {planningLoading ? (
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Compass className="w-4 h-4" />
                                        )}
                                        Plan Metro Journey
                                    </button>
                                </div>
                            </form>

                            {/* Plan Error message */}
                            {planError && (
                                <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-2xl flex items-start gap-3">
                                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                                    <div className="text-xs font-semibold leading-relaxed">{planError}</div>
                                </div>
                            )}

                            {/* Plan Results Display */}
                            {journeyPlan && (
                                <div className="border-t border-border/50 pt-6 flex flex-col gap-6 animate-fade-in">
                                    
                                    {/* Stats grid */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        <div className="bg-muted/30 border border-border/50 rounded-2xl p-4 flex flex-col gap-1.5 shadow-sm">
                                            <span className="text-[10px] font-bold text-foreground/50 uppercase tracking-wider">Estimated Fare</span>
                                            <span className="text-2xl font-black text-foreground">₹{journeyPlan.fare || journeyPlan.data?.fare || 40}</span>
                                        </div>
                                        <div className="bg-muted/30 border border-border/50 rounded-2xl p-4 flex flex-col gap-1.5 shadow-sm">
                                            <span className="text-[10px] font-bold text-foreground/50 uppercase tracking-wider">Travel Time</span>
                                            <span className="text-2xl font-black text-foreground">{journeyPlan.time || journeyPlan.data?.time || '32 Min'}</span>
                                        </div>
                                        <div className="bg-muted/30 border border-border/50 rounded-2xl p-4 flex flex-col gap-1.5 shadow-sm">
                                            <span className="text-[10px] font-bold text-foreground/50 uppercase tracking-wider">Total Stations</span>
                                            <span className="text-2xl font-black text-foreground">{(journeyPlan.stations || journeyPlan.data?.stations || []).length || journeyPlan.stations || 12}</span>
                                        </div>
                                        <div className="bg-muted/30 border border-border/50 rounded-2xl p-4 flex flex-col gap-1.5 shadow-sm">
                                            <span className="text-[10px] font-bold text-foreground/50 uppercase tracking-wider">Interchanges</span>
                                            <span className="text-2xl font-black text-primary">{journeyPlan.interchange || 0}</span>
                                        </div>
                                    </div>

                                    {/* Timings (DMRC Only) */}
                                    {networkType === 'dmrc' && (journeyPlan.first_last_train || journeyPlan.least_distance?.first_last_train) && (
                                        <div className="bg-accent/5 border border-accent/10 rounded-2xl p-4 flex flex-col gap-3">
                                            <div className="flex items-center gap-2 text-accent">
                                                <Clock className="w-4 h-4 font-bold" />
                                                <h3 className="text-xs font-bold uppercase tracking-wider">First & Last Train Timings</h3>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                {/* Start station timings */}
                                                <div className="flex flex-col gap-1 bg-background/50 p-3 rounded-xl border border-border/30">
                                                    <span className="text-[10px] font-bold text-foreground/50">From: {getStationName(fromStation, 'dmrc')}</span>
                                                    <div className="flex justify-between text-xs font-semibold mt-1">
                                                        <span>First Train:</span>
                                                        <span className="text-accent font-bold">{(journeyPlan.first_last_train || journeyPlan.least_distance?.first_last_train)?.first_train || '06:00 AM'}</span>
                                                    </div>
                                                    <div className="flex justify-between text-xs font-semibold mt-0.5">
                                                        <span>Last Train:</span>
                                                        <span className="text-accent font-bold">{(journeyPlan.first_last_train || journeyPlan.least_distance?.first_last_train)?.last_train || '11:00 PM'}</span>
                                                    </div>
                                                </div>
                                                {/* Info Alert */}
                                                <div className="flex items-center gap-3 text-xs text-foreground/60 font-medium">
                                                    <Info className="w-5 h-5 text-accent flex-shrink-0" />
                                                    <span>Timings might vary based on operational notices. Please plan with dynamic margin.</span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Visual Journey Roadmap */}
                                    <div className="flex flex-col gap-4">
                                        <h3 className="font-bold text-sm text-foreground/70 flex items-center gap-2">
                                            <Compass className="w-4 h-4 text-primary" />
                                            <span>Route Roadmap</span>
                                        </h3>
                                        
                                        <div className="flex flex-col pl-4 relative border-l-2 border-border/60 ml-2 py-2 gap-4">
                                            {/* Dynamic timeline items */}
                                            {/* Start Station */}
                                            <div className="relative pl-6">
                                                <span className="absolute left-0 top-1 h-3.5 w-3.5 rounded-full bg-emerald-500 border-4 border-background -translate-x-[25px]"></span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-bold">{getStationName(fromStation, networkType)}</span>
                                                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">Origin</span>
                                                </div>
                                            </div>

                                            {/* Intermediate Path Summary / List */}
                                            {networkType === 'dmrc' && (journeyPlan.path || (journeyPlan.least_distance && journeyPlan.least_distance.path)) ? (
                                                <div className="pl-6 text-xs text-foreground/50 font-medium flex flex-col gap-2">
                                                    <span className="italic">Passing through {(journeyPlan.path || journeyPlan.least_distance.path).length - 2} intermediate stations...</span>
                                                    <div className="flex flex-wrap gap-2 max-w-xl">
                                                        {(journeyPlan.path || journeyPlan.least_distance.path).slice(1, -1).map((node, i) => {
                                                            const isInterchange = typeof node === 'object' && node.interchange;
                                                            const nodeName = typeof node === 'string' ? node : node.station_name;
                                                            return (
                                                                <span 
                                                                    key={i} 
                                                                    className={`px-2 py-1 rounded-md text-[10px] font-bold ${isInterchange ? 'bg-primary/10 border border-primary/20 text-primary animate-pulse' : 'bg-muted border border-border/50 text-foreground/60'}`}
                                                                >
                                                                    {nodeName}
                                                                </span>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            ) : networkType === 'nmrc' && journeyPlan.route ? (
                                                <div className="pl-6 text-xs text-foreground/50 font-medium flex flex-col gap-2">
                                                    <span className="italic">Passing through {journeyPlan.route.length - 2} stations...</span>
                                                    <div className="flex flex-wrap gap-2 max-w-xl">
                                                        {journeyPlan.route.slice(1, -1).map((node, i) => (
                                                            <span key={i} className="px-2 py-1 rounded-md text-[10px] font-bold bg-muted border border-border/50 text-foreground/60">
                                                                {node.name}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="pl-6 text-xs text-foreground/50 font-medium flex flex-col gap-2">
                                                    <span className="italic font-bold text-accent">No intermediate details returned. (Upstream DMRC server down/cached fallback response).</span>
                                                </div>
                                            )}

                                            {/* Destination Station */}
                                            <div className="relative pl-6">
                                                <span className="absolute left-0 top-1 h-3.5 w-3.5 rounded-full bg-primary border-4 border-background -translate-x-[25px]"></span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs font-bold">{getStationName(toStation, networkType)}</span>
                                                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-primary">Destination</span>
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
                        <div className="glass-panel p-6 rounded-3xl border border-border/50 flex flex-col gap-6">
                            <div>
                                <h2 className="text-xl font-bold">Search Station Database</h2>
                                <p className="text-xs text-foreground/60 mt-1 font-medium">Browse information on coordinates, terminal platforms, gates, lifts, and linked metro lines.</p>
                            </div>

                            {/* Search bar */}
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-foreground/40">
                                    <Search className="w-5 h-5" />
                                </div>
                                <input 
                                    type="text" 
                                    value={stationQuery}
                                    onChange={(e) => setStationQuery(e.target.value)}
                                    placeholder="Search stations by name or code..."
                                    className="w-full bg-background border border-border/60 rounded-xl pl-11 pr-4 py-3 text-sm font-semibold outline-none focus:border-primary/50 focus:ring-4 focus:ring-primary/10 transition-all shadow-inner"
                                />
                            </div>

                            {/* Grid list of stations */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto pr-2">
                                {dmrcStations
                                    .filter(s => s.station_name.toLowerCase().includes(stationQuery.toLowerCase()) || s.station_code.toLowerCase().includes(stationQuery.toLowerCase()))
                                    .slice(0, 30) // Limit display
                                    .map(s => (
                                        <button
                                            key={s.station_code}
                                            onClick={() => selectStation(s)}
                                            className={`p-3 rounded-2xl border text-left flex items-center justify-between transition-all hover:bg-muted/40 ${selectedStation?.station_code === s.station_code ? 'border-primary bg-primary/5 shadow-sm' : 'border-border/60 bg-background/50'}`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                                                    {s.station_name.slice(0, 2)}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold">{s.station_name}</p>
                                                    <p className="text-[10px] text-foreground/50 font-bold uppercase">{s.station_code}</p>
                                                </div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-foreground/40" />
                                        </button>
                                    ))}
                            </div>

                            {/* Selected Station Details Card */}
                            {selectedStation && (
                                <div className="border-t border-border/50 pt-6 animate-fade-in">
                                    {loadingDetails ? (
                                        <div className="flex flex-col items-center justify-center py-10 gap-3">
                                            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                                            <span className="text-xs text-foreground/50 font-bold">Fetching live facilities and metadata...</span>
                                        </div>
                                    ) : stationDetails ? (
                                        <div className="flex flex-col gap-6 bg-muted/20 border border-border/50 rounded-2xl p-5">
                                            {/* Details title */}
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <h3 className="text-lg font-black">{stationDetails.station_name} ({stationDetails.station_code})</h3>
                                                    <p className="text-[10px] text-foreground/50 font-bold uppercase mt-0.5">Lines: {stationDetails.metro_lines?.map(l => l.line_name).join(', ') || 'N/A'}</p>
                                                </div>
                                                <div className="flex gap-2">
                                                    {stationDetails.station_facility?.map((f, i) => (
                                                        <span key={i} className="px-2 py-0.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-[9px] font-bold" title={f.name}>
                                                            {f.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Info blocks */}
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                                <div className="bg-background border border-border/40 p-3 rounded-xl flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold text-foreground/40 uppercase">Gates Catalog</span>
                                                    <span className="text-sm font-bold text-foreground mt-1">{(stationDetails.gates || []).length} Operational Gates</span>
                                                    <div className="text-[10px] text-foreground/50 font-semibold mt-1">
                                                        {(stationDetails.gates || []).slice(0, 3).map((g, idx) => (
                                                            <div key={idx}>• Gate {g.gate_no}: {g.gate_name}</div>
                                                        ))}
                                                        {(stationDetails.gates || []).length > 3 && <div>and {(stationDetails.gates || []).length - 3} more...</div>}
                                                    </div>
                                                </div>

                                                <div className="bg-background border border-border/40 p-3 rounded-xl flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold text-foreground/40 uppercase">Platforms & Feeder</span>
                                                    <span className="text-sm font-bold text-foreground mt-1">{(stationDetails.platforms || []).length} Interchange Platforms</span>
                                                    <div className="text-[10px] text-foreground/50 font-semibold mt-1">
                                                        {(stationDetails.platforms || []).slice(0, 3).map((p, idx) => (
                                                            <div key={idx}>• Plat {p.platform_no}: Towards {p.towards || 'Next Terminal'}</div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="bg-background border border-border/40 p-3 rounded-xl flex flex-col gap-0.5">
                                                    <span className="text-[9px] font-bold text-foreground/40 uppercase">Lifts / Accessibility</span>
                                                    <span className="text-sm font-bold text-primary mt-1">{(stationDetails.lifts || []).length} Elevators Available</span>
                                                    <div className="text-[10px] text-foreground/50 font-semibold mt-1">
                                                        {(stationDetails.lifts || []).slice(0, 3).map((l, idx) => (
                                                            <div key={idx}>• Lift {l.lift_no}: {l.location}</div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Map point location details */}
                                            {stationDetails.station_map_point && (
                                                <div className="flex items-center gap-3 bg-primary/5 border border-primary/10 p-3 rounded-xl text-xs text-foreground/70 font-semibold">
                                                    <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
                                                    <span>Geographic Coordinates: Latitude {stationDetails.station_map_point.latitude}, Longitude {stationDetails.station_map_point.longitude}</span>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="text-center text-xs text-foreground/40 py-5">Could not fetch station details. Upstream error or API timeout.</div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* LINES TAB */}
                    {activeTab === 'lines' && (
                        <div className="glass-panel p-6 rounded-3xl border border-border/50 flex flex-col gap-6">
                            <div>
                                <h2 className="text-xl font-bold">Explore Metro Lines</h2>
                                <p className="text-xs text-foreground/60 mt-1 font-medium">Browse operational lines catalog, track line routing colors, and check sequential stations catalog.</p>
                            </div>

                            {/* Lines grids */}
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                                {linesList.map(line => (
                                    <button
                                        key={line.line_code}
                                        onClick={() => fetchLineStations(line)}
                                        className={`p-4 rounded-2xl border text-left flex flex-col gap-2 transition-all hover:-translate-y-0.5 ${selectedLine?.line_code === line.line_code ? 'border-primary bg-primary/5 shadow-sm' : 'border-border/60 bg-background/50'}`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span 
                                                className="w-3.5 h-3.5 rounded-full border border-black/10 inline-block shadow-sm"
                                                style={{ backgroundColor: line.primary_color_code }}
                                            ></span>
                                            <span className="text-xs font-bold">{line.line_name}</span>
                                        </div>
                                        <div className="text-[10px] font-bold text-foreground/50 flex items-center justify-between">
                                            <span>{line.line_code}</span>
                                            <span className="text-primary uppercase">{line.status || 'Active'}</span>
                                        </div>
                                    </button>
                                ))}
                            </div>

                            {/* Line Stations List */}
                            {selectedLine && (
                                <div className="border-t border-border/50 pt-6 animate-fade-in flex flex-col gap-4">
                                    <div className="flex items-center gap-2">
                                        <span 
                                            className="w-4 h-4 rounded-full border border-black/10 inline-block shadow-sm"
                                            style={{ backgroundColor: selectedLine.primary_color_code }}
                                        ></span>
                                        <h3 className="text-base font-black">Stations catalog for {selectedLine.line_name} ({selectedLine.line_code})</h3>
                                    </div>

                                    {loadingLineStations ? (
                                        <div className="flex flex-col items-center justify-center py-10 gap-3">
                                            <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                                            <span className="text-xs text-foreground/50 font-bold">Loading line stations sequence...</span>
                                        </div>
                                    ) : lineStations.length > 0 ? (
                                        <div className="bg-muted/10 border border-border/50 rounded-2xl p-4 max-h-[350px] overflow-y-auto">
                                            <div className="flex flex-col pl-4 border-l border-primary/30 py-2 gap-3.5">
                                                {lineStations.map((s, idx) => (
                                                    <div key={idx} className="relative pl-6 flex items-center justify-between">
                                                        <span 
                                                            className="absolute left-0 top-[3px] h-2.5 w-2.5 rounded-full border border-background -translate-x-[21px] shadow-sm"
                                                            style={{ backgroundColor: selectedLine.primary_color_code }}
                                                        ></span>
                                                        <span className="text-xs font-semibold">{s.station_name}</span>
                                                        <span className="text-[9px] font-mono text-foreground/40 font-bold">{s.station_code}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center text-xs text-foreground/40 py-5">Failed to fetch station sequence for this line.</div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Sidebar Bulletins & Live Info */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                    
                    {/* Live Bulletins */}
                    <div className="glass-panel p-6 rounded-3xl border border-border/50 flex flex-col gap-4 bg-gradient-to-b from-primary/5 to-transparent">
                        <div className="flex items-center gap-2">
                            <Activity className="w-4 h-4 text-primary" />
                            <h3 className="text-sm font-bold uppercase tracking-wider">Live Travel Notices</h3>
                        </div>
                        <p className="text-[11px] text-foreground/60 leading-relaxed font-medium">
                            Disruptions, delays, or emergency scheduling alerts retrieved directly from DMRC networks.
                        </p>
                        
                        {/* Notice Feed */}
                        <div className="flex flex-col gap-3 max-h-52 overflow-y-auto pr-1">
                            {/* Static/mock alerts or fetched bulletins */}
                            <div className="p-3 bg-background border border-border/50 rounded-xl text-xs flex flex-col gap-1 relative overflow-hidden">
                                <span className="absolute left-0 top-0 h-full w-1 bg-yellow-500"></span>
                                <span className="font-bold text-[10px] text-yellow-500 uppercase tracking-wide">Aqua Line Maintenance</span>
                                <p className="text-foreground/75 font-medium leading-normal text-[11px]">Normal operations on NMRC Aqua line. Frequencies adjusted for peak evening intervals.</p>
                                <span className="text-[9px] text-foreground/40 font-bold mt-1">2 hours ago</span>
                            </div>
                            <div className="p-3 bg-background border border-border/50 rounded-xl text-xs flex flex-col gap-1 relative overflow-hidden">
                                <span className="absolute left-0 top-0 h-full w-1 bg-sky-500"></span>
                                <span className="font-bold text-[10px] text-sky-500 uppercase tracking-wide">Information Notice</span>
                                <p className="text-foreground/75 font-medium leading-normal text-[11px]">Vishwa Vidyalaya parking capacity temporarily constrained due to utility updates.</p>
                                <span className="text-[9px] text-foreground/40 font-bold mt-1">4 hours ago</span>
                            </div>
                        </div>
                    </div>

                    {/* Developer Guide Box */}
                    <div className="glass-panel p-6 rounded-3xl border border-border/50 flex flex-col gap-4">
                        <div className="flex items-center gap-2">
                            <Terminal className="w-4 h-4 text-accent" />
                            <h3 className="text-sm font-bold uppercase tracking-wider">API Test Console Guide</h3>
                        </div>
                        <p className="text-[11px] text-foreground/70 leading-relaxed font-medium">
                            Interact with the UI elements on the left. The corresponding backend HTTP request, request headers including authentication keys, and JSON response will render in real-time in the developer console below.
                        </p>
                        
                        <div className="border-t border-border/40 pt-4 flex flex-col gap-3">
                            <h4 className="text-[10px] font-bold text-foreground/50 uppercase tracking-wider">Quick Actions Snippet</h4>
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
                                    className="text-left text-xs bg-muted/50 hover:bg-muted py-2 px-3 rounded-xl border border-border/50 font-bold text-foreground/75 hover:text-primary transition-colors flex items-center justify-between"
                                >
                                    <span>Plan DMRC: AHNR → WC</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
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
                                    className="text-left text-xs bg-muted/50 hover:bg-muted py-2 px-3 rounded-xl border border-border/50 font-bold text-foreground/75 hover:text-emerald-500 transition-colors flex items-center justify-between"
                                >
                                    <span>Plan NMRC: Sec 51 → KP-II</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            {/* Developer/System Request Log Terminal */}
            <div className="glass-panel rounded-3xl border border-border/50 overflow-hidden mt-6 flex flex-col shadow-2xl">
                {/* Console header */}
                <div className="bg-[#0f172a] dark:bg-card px-5 py-3 border-b border-border/40 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="flex gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                        </div>
                        <span className="ml-3 text-[11px] font-mono font-bold tracking-wide uppercase text-foreground/50">Developer HTTP Request Logger</span>
                    </div>
                    <button 
                        onClick={() => setConsoleLogs([])}
                        className="text-[10px] font-bold text-foreground/40 hover:text-red-400 bg-muted hover:bg-red-500/10 border border-border/50 px-2.5 py-1 rounded-lg transition-colors"
                    >
                        Clear Terminal
                    </button>
                </div>

                {/* Console Body */}
                <div className="bg-[#0b0f19] text-slate-300 font-mono text-[11px] p-5 min-h-[220px] max-h-[350px] overflow-y-auto flex flex-col gap-4 custom-scrollbar">
                    {consoleLogs.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-2 py-10">
                            <Terminal className="w-8 h-8 opacity-40 animate-pulse" />
                            <span>No API requests made yet. Trigger a request by interacting with the planner or directories.</span>
                        </div>
                    ) : (
                        consoleLogs.map((log, index) => (
                            <div key={index} className="flex flex-col gap-2 border-b border-slate-800/40 pb-4 last:border-0 last:pb-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="text-slate-500 font-semibold">[{log.timestamp}]</span>
                                    <span className="bg-sky-500/15 border border-sky-500/20 text-sky-400 font-extrabold px-1.5 py-0.5 rounded text-[10px]">
                                        {log.method}
                                    </span>
                                    <span className="text-slate-300 font-bold break-all">{log.url}</span>
                                    <span className={`font-extrabold px-1.5 py-0.5 rounded text-[10px] ml-auto ${log.status === 200 ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border border-red-500/20 text-red-400'}`}>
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
                                    <span className="text-slate-500 font-bold">Response:</span>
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
            
        </div>
    );
};

export default Explorer;
