/**
 * Metro Routes Developer Portal — Application Logic
 *
 * Uses Appwrite Web SDK (loaded via CDN) for authentication and database.
 * Fully portable: only config.js needs to change when moving hosts.
 */

// ─── Appwrite SDK Setup ───
// Load Appwrite SDK from CDN
const appwriteScript = document.createElement('script');
appwriteScript.src = 'https://cdn.jsdelivr.net/npm/appwrite@16.0.2/dist/iife/sdk.js';
appwriteScript.onload = () => {
    initApp();
};
document.head.appendChild(appwriteScript);

// Apply local/system theme immediately to prevent flash
applySystemThemeFallback();

let client, account, databases;
let currentUser = null;

function initApp() {
    const { Client, Account, Databases } = Appwrite;

    client = new Client()
        .setEndpoint(CONFIG.APPWRITE_ENDPOINT)
        .setProject(CONFIG.APPWRITE_PROJECT_ID);

    account = new Account(client);
    databases = new Databases(client);

    // Check existing session
    checkSession();
    // Load global theme
    loadGlobalTheme();
}

// ─── Auth Functions ───

async function checkSession() {
    // Check if returning from OAuth2 redirect with token
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('userId');
    const secret = urlParams.get('secret');

    if (userId && secret) {
        try {
            await account.createSession(userId, secret);
            // Clear URL params
            window.history.replaceState({}, document.title, window.location.pathname);
        } catch (e) {
            console.error('Failed to exchange OAuth token', e);
        }
    }

    try {
        currentUser = await account.get();
        onLoginSuccess();
    } catch (e) {
        // No active session
        currentUser = null;
        showState('login');
    }
}

function handleGoogleLogin() {
    if (typeof Appwrite === 'undefined' || !account) {
        alert('The Appwrite SDK is still loading or failed to load. Please check your network and try again.');
        return;
    }
    // Redirect cleanly without hash/query to ensure Appwrite callback works
    const currentUrl = window.location.origin + window.location.pathname;
    const { OAuthProvider } = Appwrite;
    
    // Use createOAuth2Token instead of Session to avoid 3rd-party cookie blocking issues
    account.createOAuth2Token(
        OAuthProvider ? OAuthProvider.Google : 'google',
        currentUrl,  // success redirect
        currentUrl   // failure redirect
    );
}

async function handleLogout() {
    try {
        await account.deleteSession('current');
        currentUser = null;
        showState('login');
        document.getElementById('user-bar').classList.add('hidden');
        document.getElementById('admin-section').classList.add('hidden');
        document.getElementById('btn-login').classList.remove('hidden');
    } catch (e) {
        console.error('Logout failed', e);
    }
}

// ─── Post-Login Logic ───

async function onLoginSuccess() {
    // Update nav
    document.getElementById('btn-login').classList.add('hidden');

    // Show user bar
    const userBar = document.getElementById('user-bar');
    userBar.classList.remove('hidden');
    document.getElementById('user-email').textContent = currentUser.email || 'Logged in';

    // Check if admin
    if (currentUser.email === CONFIG.ADMIN_EMAIL) {
        document.getElementById('admin-section').classList.remove('hidden');
        loadAdminRequests();
    }

    // Check API key status
    await checkApiKeyStatus();
}

async function checkApiKeyStatus() {
    try {
        const { Query } = Appwrite;
        const response = await databases.listDocuments(
            CONFIG.APPWRITE_DATABASE_ID,
            CONFIG.APPWRITE_COLLECTION_ID,
            [
                Query.equal('userId', currentUser.$id),
                Query.limit(1)
            ]
        );

        if (response.total > 0) {
            const doc = response.documents[0];
            if (doc.status === 'approved' && doc.apiKey) {
                showState('approved');
                document.getElementById('api-key-value').textContent = doc.apiKey;
            } else if (doc.status === 'pending') {
                showState('pending');
            } else if (doc.status === 'rejected') {
                showState('rejected');
            } else {
                showState('request');
            }
        } else {
            showState('request');
        }
    } catch (e) {
        console.error('Failed to check API status', e);
        showState('request');
    }
}

// ─── API Key Request ───

async function submitRequest() {
    const usecase = document.getElementById('usecase').value.trim();
    if (!usecase) {
        alert('Please describe your use case.');
        return;
    }

    const btn = document.getElementById('btn-submit');
    btn.disabled = true;
    btn.textContent = 'Submitting...';

    try {
        const { ID } = Appwrite;
        await databases.createDocument(
            CONFIG.APPWRITE_DATABASE_ID,
            CONFIG.APPWRITE_COLLECTION_ID,
            ID.unique(),
            {
                userId: currentUser.$id,
                email: currentUser.email,
                status: 'pending',
                usecase: usecase,
                apiKey: null,
            }
        );
        showState('pending');
    } catch (e) {
        console.error('Submit failed', e);
        alert('Failed to submit request. ' + (e.message || ''));
        btn.disabled = false;
        btn.textContent = 'Submit Request';
    }
}

function copyApiKey() {
    const key = document.getElementById('api-key-value').textContent;
    navigator.clipboard.writeText(key).then(() => {
        alert('API Key copied to clipboard!');
    }).catch(() => {
        // Fallback
        const textarea = document.createElement('textarea');
        textarea.value = key;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        alert('API Key copied!');
    });
}

// ─── Admin Functions ───

async function loadAdminRequests() {
    const container = document.getElementById('admin-requests');

    try {
        const { Query } = Appwrite;
        const response = await databases.listDocuments(
            CONFIG.APPWRITE_DATABASE_ID,
            CONFIG.APPWRITE_COLLECTION_ID,
            [
                Query.equal('status', 'pending'),
                Query.orderDesc('$createdAt')
            ]
        );

        if (response.total === 0) {
            container.innerHTML = '<p class="loading-text">No pending requests. 🎉</p>';
            return;
        }

        container.innerHTML = response.documents.map(doc => `
            <div class="admin-request-card" id="request-${doc.$id}">
                <div class="request-info">
                    <div class="request-email">${escapeHtml(doc.email)}</div>
                    <div class="request-date">Requested: ${new Date(doc.$createdAt).toLocaleDateString()}</div>
                    <div class="request-usecase">${escapeHtml(doc.usecase || 'No use case provided')}</div>
                </div>
                <div class="request-actions">
                    <button class="btn btn-danger btn-sm" onclick="handleAdminAction('${doc.$id}', 'rejected')">Reject</button>
                    <button class="btn btn-success btn-sm" onclick="handleAdminAction('${doc.$id}', 'approved')">Approve</button>
                </div>
            </div>
        `).join('');
    } catch (e) {
        console.error('Failed to load admin requests', e);
        container.innerHTML = '<p class="loading-text">Failed to load requests.</p>';
    }
}

async function handleAdminAction(docId, action) {
    try {
        const data = { status: action };
        if (action === 'approved') {
            data.apiKey = generateApiKey();
        }

        await databases.updateDocument(
            CONFIG.APPWRITE_DATABASE_ID,
            CONFIG.APPWRITE_COLLECTION_ID,
            docId,
            data
        );

        // Remove from DOM with animation
        const card = document.getElementById(`request-${docId}`);
        if (card) {
            card.style.opacity = '0';
            card.style.transform = 'translateX(20px)';
            setTimeout(() => card.remove(), 300);
        }

        // Check if no more requests
        setTimeout(() => {
            const container = document.getElementById('admin-requests');
            if (!container.querySelector('.admin-request-card')) {
                container.innerHTML = '<p class="loading-text">No pending requests. 🎉</p>';
            }
        }, 350);

    } catch (e) {
        console.error(`Failed to ${action} request`, e);
        alert(`Failed to ${action} request.`);
    }
}

function generateApiKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let key = 'mr_';
    for (let i = 0; i < 32; i++) {
        key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
}

// ─── Theme Engine ───

function applySystemThemeFallback() {
    const local = localStorage.getItem('portal_theme_config');
    if (local) {
        applyTheme(JSON.parse(local));
    } else {
        applyTheme({ mode: 'system', primary: '#16A34A' });
    }
}

async function loadGlobalTheme() {
    try {
        const { Query } = Appwrite;
        const response = await databases.listDocuments(
            CONFIG.APPWRITE_DATABASE_ID,
            CONFIG.APPWRITE_COLLECTION_ID,
            [Query.equal('userId', 'global_theme')]
        );
        if (response.total > 0) {
            const config = JSON.parse(response.documents[0].usecase);
            localStorage.setItem('portal_theme_config', JSON.stringify(config));
            applyTheme(config);
            updateAdminThemeUI(config);
        }
    } catch (e) {
        console.warn('Could not load global theme from Appwrite, using fallback.', e);
    }
}

function applyTheme(config) {
    let activeMode = config.mode;
    if (activeMode === 'system') {
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        activeMode = prefersDark ? 'dark' : 'light';
    }

    document.documentElement.setAttribute('data-theme', activeMode);

    if (config.primary) {
        document.documentElement.style.setProperty('--primary', config.primary);
        // Simple hex to rgba for light variant approximation
        const r = parseInt(config.primary.slice(1, 3), 16);
        const g = parseInt(config.primary.slice(3, 5), 16);
        const b = parseInt(config.primary.slice(5, 7), 16);
        document.documentElement.style.setProperty('--primary-muted', `rgba(${r}, ${g}, ${b}, 0.15)`);
    }
}

function updateAdminThemeUI(config) {
    const modeEl = document.getElementById('theme-mode');
    const primaryEl = document.getElementById('theme-primary');
    const hexEl = document.getElementById('theme-primary-hex');

    if (modeEl && primaryEl && hexEl) {
        modeEl.value = config.mode || 'system';
        primaryEl.value = config.primary || '#16A34A';
        hexEl.textContent = primaryEl.value.toUpperCase();
    }
}

function previewTheme() {
    const mode = document.getElementById('theme-mode').value;
    const primary = document.getElementById('theme-primary').value;
    document.getElementById('theme-primary-hex').textContent = primary.toUpperCase();
    applyTheme({ mode, primary });
}

async function saveThemeGlobal() {
    const mode = document.getElementById('theme-mode').value;
    const primary = document.getElementById('theme-primary').value;
    const config = { mode, primary };

    try {
        const { Query, ID } = Appwrite;
        const response = await databases.listDocuments(
            CONFIG.APPWRITE_DATABASE_ID,
            CONFIG.APPWRITE_COLLECTION_ID,
            [Query.equal('userId', 'global_theme')]
        );

        const data = {
            userId: 'global_theme',
            email: 'admin@theme.local',
            status: 'theme',
            usecase: JSON.stringify(config),
            apiKey: null
        };

        if (response.total > 0) {
            await databases.updateDocument(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                response.documents[0].$id,
                data
            );
        } else {
            await databases.createDocument(
                CONFIG.APPWRITE_DATABASE_ID,
                CONFIG.APPWRITE_COLLECTION_ID,
                ID.unique(),
                data
            );
        }

        localStorage.setItem('portal_theme_config', JSON.stringify(config));
        alert('Global theme saved successfully!');
    } catch (e) {
        console.error('Failed to save theme globally', e);
        alert('Failed to save theme globally: ' + e.message);
    }
}

function resetTheme() {
    const defaultConfig = { mode: 'system', primary: '#16A34A' };
    updateAdminThemeUI(defaultConfig);
    applyTheme(defaultConfig);
}

// ─── Admin Tabs ───
function showAdminTab(tab) {
    document.getElementById('tab-btn-requests').classList.toggle('active', tab === 'requests');
    document.getElementById('tab-btn-theme').classList.toggle('active', tab === 'theme');

    document.getElementById('admin-requests').classList.toggle('hidden', tab !== 'requests');
    document.getElementById('admin-theme').classList.toggle('hidden', tab !== 'theme');
}

// Listen for system theme changes
if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        const local = localStorage.getItem('portal_theme_config');
        const config = local ? JSON.parse(local) : { mode: 'system', primary: '#16A34A' };
        if (config.mode === 'system') {
            applyTheme(config);
        }
    });
}

// ─── UI Helpers ───

function showState(state) {
    ['login', 'request', 'pending', 'approved', 'rejected'].forEach(s => {
        const el = document.getElementById(`state-${s}`);
        if (el) el.classList.toggle('hidden', s !== state);
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ─── Code Tabs ───

function switchTab(lang) {
    // Update tab styles
    document.querySelectorAll('.tab').forEach(t => {
        if (t.textContent.toLowerCase() === lang.toLowerCase() || (lang === 'javascript' && t.textContent === 'JavaScript') || (lang === 'curl' && t.textContent === 'cURL') || (lang === 'python' && t.textContent === 'Python')) {
            t.classList.add('active');
        } else {
            t.classList.remove('active');
        }
    });

    // Show/hide code blocks
    ['python', 'javascript', 'curl'].forEach(l => {
        const block = document.getElementById(`code-${l}`);
        block.classList.toggle('hidden', l !== lang);
    });
}

// ─── Scroll Effects ───
window.addEventListener('scroll', () => {
    const navbar = document.getElementById('navbar');
    if (window.scrollY > 50) {
        navbar.style.background = 'rgba(10, 10, 10, 0.95)';
    } else {
        navbar.style.background = 'rgba(10, 10, 10, 0.8)';
    }
});
