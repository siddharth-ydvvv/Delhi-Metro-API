import React, { createContext, useContext, useState, useEffect } from 'react';
import { databases } from './ThemeContext';
import { CONFIG } from '../config';
import { useAuth } from './AuthContext';
import { Query, ID } from 'appwrite';

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
    const { user, isAdmin } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        if (user) {
            fetchNotifications();
            // Poll for notifications every 30 seconds
            const interval = setInterval(fetchNotifications, 30000);
            return () => clearInterval(interval);
        } else {
            setNotifications([]);
            setUnreadCount(0);
        }
    }, [user]);

    const fetchNotifications = async () => {
        try {
            const queries = [
                Query.equal('status', 'notification'),
                Query.orderDesc('$createdAt'),
                Query.limit(20)
            ];
            
            // Appwrite doesn't support 'OR' queries easily in older versions, 
            // so if isAdmin, we fetch both user specific and 'admin' specific.
            // Wait, actually we can just fetch all notifications for this user, 
            // and if admin, we do a separate query or fetch all and merge.
            
            let allDocs = [];
            const res1 = await databases.listDocuments(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, [...queries, Query.equal('userId', user.$id)]);
            allDocs = [...res1.documents];

            if (isAdmin) {
                const res2 = await databases.listDocuments(CONFIG.APPWRITE_DATABASE_ID, CONFIG.APPWRITE_COLLECTION_ID, [...queries, Query.equal('userId', 'admin')]);
                allDocs = [...allDocs, ...res2.documents];
            }

            // Sort by createdAt descending
            allDocs.sort((a, b) => new Date(b.$createdAt) - new Date(a.$createdAt));
            // Keep top 20
            allDocs = allDocs.slice(0, 20);
            
            const parsedNotifications = allDocs.map(doc => {
                try {
                    const data = JSON.parse(doc.usecase);
                    return { ...doc, data };
                } catch(e) {
                    return { ...doc, data: { title: 'Notification', message: doc.usecase, read: true } };
                }
            });
            
            setNotifications(parsedNotifications);
            setUnreadCount(parsedNotifications.filter(n => !n.data.read).length);
        } catch (e) {
            console.error('Failed to fetch notifications', e);
        }
    };

    const markAsRead = async (docId, currentData) => {
        try {
            const updatedData = { ...currentData, read: true };
            await databases.updateDocument(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                docId,
                { usecase: JSON.stringify(updatedData) }
            );
            
            // Update local state immediately
            const updatedNotifications = notifications.map(n => 
                n.$id === docId ? { ...n, data: updatedData } : n
            );
            setNotifications(updatedNotifications);
            setUnreadCount(updatedNotifications.filter(n => !n.data.read).length);
        } catch (e) {
            console.error('Failed to mark read', e);
        }
    };

    const sendNotification = async (targetUserId, targetEmail, title, message, type = 'info') => {
        try {
            const data = { title, message, read: false, type };
            await databases.createDocument(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                ID.unique(),
                {
                    userId: targetUserId,
                    email: targetEmail,
                    status: 'notification',
                    usecase: JSON.stringify(data),
                    apiKey: null
                }
            );
        } catch (e) {
            console.error('Failed to send notification', e);
        }
    };

    return (
        <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, sendNotification, fetchNotifications }}>
            {children}
        </NotificationContext.Provider>
    );
};
