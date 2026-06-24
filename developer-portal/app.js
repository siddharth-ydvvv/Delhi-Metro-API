/**
 * Metro Routes Developer Portal — Application Logic
 *
 * Uses Appwrite Web SDK (loaded via CDN) for authentication and database.
 * Fully portable: only config.js needs to change when moving hosts.
 */

// ─── Appwrite SDK Setup ───
// Load Appwrite SDK from CDN
const appwriteScript = document.createElement('script');
appwriteScript.src = 'https://cdn.jsdelivr.net/npm/appwrite@16.0.2/dist/appwrite.min.js';
appwriteScript.onload = () => {
    initApp();
};
document.head.appendChild(appwriteScript);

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
}

// ─── Auth Functions ───

async function checkSession() {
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
    const currentUrl = window.location.href.split('#')[0]; // Remove hash
    account.createOAuth2Session(
        'google',
        currentUrl + '#access',  // success redirect
        currentUrl + '#access'   // failure redirect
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
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    event.target.classList.add('active');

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
