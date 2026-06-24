import React, { createContext, useContext, useState, useEffect } from 'react';
import { Client, Account, OAuthProvider } from 'appwrite';
import { CONFIG } from '../config';

const AuthContext = createContext();

const client = new Client()
    .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
    .setProject(CONFIG.APPWRITE_PROJECT_ID);

export const account = new Account(client);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);

    useEffect(() => {
        checkSession();
    }, []);

    const checkSession = async () => {
        try {
            // Check if returning from OAuth redirect with Token
            const urlParams = new URLSearchParams(window.location.search);
            const userId = urlParams.get('userId');
            const secret = urlParams.get('secret');

            if (userId && secret) {
                await account.createSession(userId, secret);
                window.location.href = '/dashboard';
                return;
            }

            const sessionUser = await account.get();
            setUser(sessionUser);
            setIsAdmin(sessionUser.labels?.includes('admin') || false);
        } catch (error) {
            setUser(null);
            setIsAdmin(false);
        } finally {
            setLoading(false);
        }
    };

    const login = () => {
        const currentUrl = window.location.origin + window.location.pathname;
        account.createOAuth2Token(OAuthProvider.Google, currentUrl, currentUrl);
    };

    const logout = async () => {
        await account.deleteSession('current');
        setUser(null);
        setIsAdmin(false);
    };

    return (
        <AuthContext.Provider value={{ user, isAdmin, loading, login, logout, checkSession }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
