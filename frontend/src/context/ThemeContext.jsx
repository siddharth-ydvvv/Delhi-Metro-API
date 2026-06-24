import React, { createContext, useContext, useState, useEffect } from 'react';
import { Client, Databases, Query } from 'appwrite';
import { CONFIG } from '../config';

const ThemeContext = createContext();

const client = new Client()
    .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
    .setProject(CONFIG.APPWRITE_PROJECT_ID);

export const databases = new Databases(client);

export const ThemeProvider = ({ children }) => {
    const [themeMode, setThemeMode] = useState('light');
    const [globalConfig, setGlobalConfig] = useState({ primary: '#16A34A', radius: '12px' });

    useEffect(() => {
        loadGlobalTheme();

        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleThemeChange = (e) => {
            const userMode = localStorage.getItem('portal_user_mode');
            if (userMode === 'system' || !userMode) {
                const newMode = e.matches ? 'dark' : 'light';
                setThemeMode(newMode);
                document.documentElement.setAttribute('data-theme', newMode);
            }
        };

        mediaQuery.addEventListener('change', handleThemeChange);
        return () => mediaQuery.removeEventListener('change', handleThemeChange);
    }, []);

    const loadGlobalTheme = async () => {
        try {
            const response = await databases.listDocuments(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                [Query.equal('userId', 'global_theme')]
            );
            if (response.total > 0) {
                const config = JSON.parse(response.documents[0].usecase);
                setGlobalConfig(config);
                applyThemeStyles(config);
            } else {
                applyThemeStyles(globalConfig);
            }
        } catch (e) {
            console.warn('Could not load global theme', e);
            applyThemeStyles(globalConfig);
        }
    };

    const applyThemeStyles = (config) => {
        const userMode = localStorage.getItem('portal_user_mode');
        let activeMode = userMode || config.mode || 'light';
        
        if (activeMode === 'system') {
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            activeMode = prefersDark ? 'dark' : 'light';
        }

        setThemeMode(activeMode);
        document.documentElement.setAttribute('data-theme', activeMode);

        if (config.primary) {
            document.documentElement.style.setProperty('--primary', config.primary);
            const r = parseInt(config.primary.slice(1, 3), 16);
            const g = parseInt(config.primary.slice(3, 5), 16);
            const b = parseInt(config.primary.slice(5, 7), 16);
            document.documentElement.style.setProperty('--primary-muted', `rgba(${r}, ${g}, ${b}, 0.15)`);
        }
        
        if (config.radius) {
            document.documentElement.style.setProperty('--radius', config.radius);
        }
    };

    const toggleTheme = () => {
        let newMode;
        const currentStored = localStorage.getItem('portal_user_mode');
        
        // Cycle: light -> dark -> system -> light
        if (currentStored === 'light') newMode = 'dark';
        else if (currentStored === 'dark') newMode = 'system';
        else newMode = 'light'; // default to light from system

        localStorage.setItem('portal_user_mode', newMode);
        
        if (newMode === 'system') {
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            setThemeMode(prefersDark ? 'dark' : 'light');
            document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
        } else {
            setThemeMode(newMode);
            document.documentElement.setAttribute('data-theme', newMode);
        }
    };

    return (
        <ThemeContext.Provider value={{ themeMode, toggleTheme, globalConfig, loadGlobalTheme }}>
            {children}
        </ThemeContext.Provider>
    );
};

export const useTheme = () => useContext(ThemeContext);
