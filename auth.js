// Supabase Configuration
const SUPABASE_URL = 'https://qoudtflwwutwqwbggyjj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvdWR0Zmx3d3V0d3F3YmdneWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MTE0NzgsImV4cCI6MjA5NTQ4NzQ3OH0.kP5qmi3zTEVBYFKhLmQhgywv7A0PuB1ihlr5l4FhbUA';

// Initialize Supabase client
const supabaseAuth = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// DOM Elements
const googleLoginBtn = document.getElementById('google-login-btn');
const authStatus = document.getElementById('auth-status');

// Check for existing session on page load
async function checkSession() {
    const { data: { session } } = await supabaseAuth.auth.getSession();
    
    if (session) {
        // Store user data in localStorage for use on other pages
        const userData = {
            id: session.user.id,
            email: session.user.email,
            avatar_url: session.user.user_metadata.avatar_url,
            full_name: session.user.user_metadata.full_name,
            name: session.user.user_metadata.name,
            created_at: session.user.created_at
        };
        localStorage.setItem('user', JSON.stringify(userData));
        
        showStatus('✅ Vous êtes déjà connecté ! Redirection...', 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    }
}

// Google OAuth Login
async function signInWithGoogle() {
    try {
        showStatus('⏳ Connexion en cours...', 'loading');
        
        const { data, error } = await supabaseAuth.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: 'https://freezyiii.github.io/FreezyGames/auth.html',
                queryParams: {
                    access_type: 'offline',
                    prompt: 'consent',
                }
            }
        });

        if (error) throw error;
        
        // The user will be redirected to Google's OAuth page
        // After authentication, they'll be redirected back to this page
        
    } catch (error) {
        console.error('Erreur de connexion:', error);
        showStatus('❌ Erreur de connexion. Veuillez réessayer.', 'error');
    }
}

// Handle OAuth callback
async function handleAuthCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const error = urlParams.get('error');

    if (error) {
        showStatus('❌ Connexion annulée ou échouée.', 'error');
        // Clean URL
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
    }

    if (code) {
        try {
            showStatus('⏳ Finalisation de la connexion...', 'loading');
            
            const { data, error } = await supabaseAuth.auth.getSession();
            
            if (error) throw error;
            
            if (data.session) {
                // Store user data in localStorage for use on other pages
                const userData = {
                    id: data.session.user.id,
                    email: data.session.user.email,
                    avatar_url: data.session.user.user_metadata.avatar_url,
                    full_name: data.session.user.user_metadata.full_name,
                    name: data.session.user.user_metadata.name,
                    created_at: data.session.user.created_at
                };
                localStorage.setItem('user', JSON.stringify(userData));
                
                showStatus('✅ Connexion réussie ! Redirection...', 'success');
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);
            } else {
                showStatus('❌ Erreur lors de la connexion.', 'error');
            }
            
            // Clean URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
        } catch (error) {
            console.error('Erreur lors du callback:', error);
            showStatus('❌ Erreur lors de la connexion.', 'error');
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }
}

// Show status message
function showStatus(message, type) {
    if (!authStatus) return;
    
    authStatus.textContent = message;
    authStatus.className = 'auth-status';
    
    if (type === 'loading') {
        authStatus.classList.add('loading');
    } else if (type === 'success') {
        authStatus.classList.add('success');
    } else if (type === 'error') {
        authStatus.classList.add('error');
    }
}

// Sign Out function (can be called from other pages)
async function signOut() {
    try {
        const { error } = await supabaseAuth.auth.signOut();
        if (error) throw error;
        localStorage.removeItem('user');
        window.location.href = 'auth.html';
    } catch (error) {
        console.error('Erreur de déconnexion:', error);
    }
}

// Event Listeners
if (googleLoginBtn) {
    googleLoginBtn.addEventListener('click', signInWithGoogle);
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    handleAuthCallback();
});

// Export functions for use in other pages
window.supabaseAuth = {
    signOut,
    client: supabaseAuth
};
