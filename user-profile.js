// User Profile Management
// This script handles displaying user profile in navbar when logged in

function initUserProfile() {
    const userData = localStorage.getItem('user');
    const authBtn = document.querySelector('.auth-btn');
    
    if (userData && authBtn) {
        const user = JSON.parse(userData);
        const displayName = user.full_name || user.name || user.email.split('@')[0];
        const avatarUrl = user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128`;
        
        // Replace login button with user profile
        const profileHTML = `
            <li class="user-profile">
                <div class="user-avatar">
                    <img src="${avatarUrl}" alt="${displayName}" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128'">
                </div>
                <div class="user-info">
                    <span class="user-name">${displayName}</span>
                </div>
                <div class="user-dropdown">
                    <button class="dropdown-toggle" id="userDropdownToggle">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="1"></circle>
                            <circle cx="12" cy="5" r="1"></circle>
                            <circle cx="12" cy="19" r="1"></circle>
                        </svg>
                    </button>
                    <div class="dropdown-menu" id="userDropdownMenu">
                        <div class="dropdown-header">
                            <span class="dropdown-email">${user.email}</span>
                        </div>
                        <a href="profile.html" class="dropdown-item profile-btn">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                <circle cx="12" cy="7" r="4"></circle>
                            </svg>
                            <span>Profil</span>
                        </a>
                        <a href="settings.html" class="dropdown-item settings-btn">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <circle cx="12" cy="12" r="3"></circle>
                                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                            </svg>
                            <span>Paramètres</span>
                        </a>
                        <button class="dropdown-item logout-btn" id="logoutBtn">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                                <polyline points="16 17 21 12 16 7"></polyline>
                                <line x1="21" y1="12" x2="9" y2="12"></line>
                            </svg>
                            <span>Déconnexion</span>
                        </button>
                    </div>
                </div>
            </li>
        `;
        
        const profileElement = document.createRange().createContextualFragment(profileHTML).firstElementChild;
        authBtn.closest('li').replaceWith(profileElement);
        
        // Add dropdown functionality
        const dropdownToggle = document.getElementById('userDropdownToggle');
        const dropdownMenu = document.getElementById('userDropdownMenu');
        const logoutBtn = document.getElementById('logoutBtn');
        
        if (dropdownToggle && dropdownMenu) {
            dropdownToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdownMenu.classList.toggle('active');
            });
            
            // Close dropdown when clicking outside
            document.addEventListener('click', () => {
                dropdownMenu.classList.remove('active');
            });
            
            // Handle logout
            if (logoutBtn) {
                logoutBtn.addEventListener('click', async () => {
                    try {
                        // Sign out from Supabase
                        const supabaseUrl = 'https://qoudtflwwutwqwbggyjj.supabase.co';
                        const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvdWR0Zmx3d3V0d3F3YmdneWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MTE0NzgsImV4cCI6MjA5NTQ4NzQ3OH0.kP5qmi3zTEVBYFKhLmQhgywv7A0PuB1ihlr5l4FhbUA';
                        const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);
                        
                        await supabase.auth.signOut();
                        
                        // Remove user data from localStorage
                        localStorage.removeItem('user');
                        
                        // Redirect to main page
                        window.location.href = 'index.html';
                    } catch (error) {
                        console.error('Erreur de déconnexion:', error);
                        // Even if Supabase sign out fails, clear localStorage and redirect
                        localStorage.removeItem('user');
                        window.location.href = 'index.html';
                    }
                });
            }
        }
    }
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initUserProfile);
} else {
    initUserProfile();
}
