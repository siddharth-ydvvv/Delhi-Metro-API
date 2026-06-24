export const CONFIG = {
    // API URL - if testing locally, change to http://localhost:8000
    API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'https://metro-routes-api.onrender.com',
    
    // Appwrite configuration
    APPWRITE_ENDPOINT: 'https://sgp.cloud.appwrite.io/v1',
    APPWRITE_PROJECT_ID: '6a2ce46a003230dcf661',
    APPWRITE_DATABASE_ID: '6a2ce492003a18046d9b',
    APPWRITE_COLLECTION_ID: 'ApiKeys',
};
