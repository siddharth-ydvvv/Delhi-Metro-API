/**
 * Developer Portal Configuration
 * 
 * IMPORTANT: When you move this website to a different hosting platform,
 * you only need to update the API_BASE_URL below. Everything else is portable.
 */
const CONFIG = {
    // The backend API URL — always stays on Render
    API_BASE_URL: 'https://delhi-metro-api.onrender.com',
    
    // Appwrite configuration (for auth & database)
    APPWRITE_ENDPOINT: 'https://sgp.cloud.appwrite.io/v1',
    APPWRITE_PROJECT_ID: '6a2ce46a003230dcf661',
    APPWRITE_DATABASE_ID: '6a2ce492003a18046d9b',
    APPWRITE_COLLECTION_ID: 'ApiKeys',
    
    // Admin email
    ADMIN_EMAIL: 'leocarnivas@gmail.com',
};
