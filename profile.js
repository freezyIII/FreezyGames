// Profile Page Management
// This script handles displaying user profile information

const SUPABASE_URL = 'https://qoudtflwwutwqwbggyjj.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvdWR0Zmx3d3V0d3F3YmdneWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MTE0NzgsImV4cCI6MjA5NTQ4NzQ3OH0.kP5qmi3zTEVBYFKhLmQhgywv7A0PuB1ihlr5l4FhbUA';
const supabaseProfile = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

document.addEventListener('DOMContentLoaded', async () => {
    await loadProfile();

    // Setup Intersection Observer for animations
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    // Observe profile elements
    document.querySelectorAll('.profile-card, .activity-card').forEach(el => {
        observer.observe(el);
    });

});

async function getSession() {
    const { data, error } = await supabaseProfile.auth.getSession();
    if (error) {
        console.error('Supabase getSession error:', error);
        return null;
    }
    return data.session;
}

async function loadProfile() {
    const userData = localStorage.getItem('user');
    const loginRequired = document.getElementById('loginRequired');
    const profileContent = document.getElementById('profileContent');

    if (!userData) {
        loginRequired.style.display = 'block';
        profileContent.style.display = 'none';
        return;
    }

    const session = await getSession();
    if (!session) {
        console.warn('Aucune session Supabase active, connexion nécessaire.');
        loginRequired.style.display = 'block';
        profileContent.style.display = 'none';
        return;
    }

    try {
        let user = JSON.parse(userData);

        // If created_at or id is missing, fetch fresh data from Supabase
        if (!user.created_at) {
            const supabaseUrl = 'https://qoudtflwwutwqwbggyjj.supabase.co';
            const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvdWR0Zmx3d3V0d3F3YmdneWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MTE0NzgsImV4cCI6MjA5NTQ4NzQ3OH0.kP5qmi3zTEVBYFKhLmQhgywv7A0PuB1ihlr5l4FhbUA';
            const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);

            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                user = {
                    email: session.user.email,
                    avatar_url: session.user.user_metadata.avatar_url,
                    full_name: session.user.user_metadata.full_name,
                    name: session.user.user_metadata.name,
                    created_at: session.user.created_at
                };
                // Update localStorage with fresh data without storing the user ID
                localStorage.setItem('user', JSON.stringify(user));
            }
        }

        // Remove any stored user ID from localStorage if present
        if (user.id) {
            delete user.id;
            localStorage.setItem('user', JSON.stringify(user));
        }

        const displayName = user.full_name || user.name || user.email.split('@')[0];
        const avatarUrl = user.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128`;

        // Show profile content
        loginRequired.style.display = 'none';
        profileContent.style.display = 'block';

        // Set profile information
        document.getElementById('profileAvatar').src = avatarUrl;
        document.getElementById('profileAvatar').onerror = function() {
            this.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128`;
        };
        document.getElementById('profileName').textContent = displayName;
        document.getElementById('profileEmail').textContent = user.email;

        // Set joined date
        if (user.created_at) {
            const joinedDate = new Date(user.created_at);
            document.getElementById('profileJoined').textContent = joinedDate.toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric'
            });
        } else {
            document.getElementById('profileJoined').textContent = 'Non disponible';
        }

        // Load user statistics
        await loadUserStats();

    } catch (error) {
        console.error('Error loading profile:', error);
        loginRequired.style.display = 'block';
        profileContent.style.display = 'none';
    }
}

async function loadUserStats() {
    // For now, set placeholder stats
    // In the future, you can fetch real stats from your database
    document.getElementById('statGames').textContent = '0';
    document.getElementById('statDownloads').textContent = '0';
    document.getElementById('statFavorites').textContent = '0';

    // Example of how to fetch stats from Supabase (uncomment when you have the tables)
    /*
    try {
        const supabaseUrl = 'https://qoudtflwwutwqwbggyjj.supabase.co';
        const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvdWR0Zmx3d3V0d3F3YmdneWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MTE0NzgsImV4cCI6MjA5NTQ4NzQ3OH0.kP5qmi3zTEVBYFKhLmQhgywv7A0PuB1ihlr5l4FhbUA';
        const supabase = window.supabase.createClient(supabaseUrl, supabaseKey);

        // Fetch download count
        const { data: downloads, error: downloadsError } = await supabase
            .from('user_downloads')
            .select('*')
            .eq('user_id', userId);

        if (!downloadsError && downloads) {
            document.getElementById('statDownloads').textContent = downloads.length;
        }

        // Fetch favorites count
        const { data: favorites, error: favoritesError } = await supabase
            .from('user_favorites')
            .select('*')
            .eq('user_id', userId);

        if (!favoritesError && favorites) {
            document.getElementById('statFavorites').textContent = favorites.length;
        }
    } catch (error) {
        console.error('Error loading user stats:', error);
    }
    */
}

// Edit Profile Modal Functionality
const editProfileBtn = document.getElementById('editProfileBtn');
const editProfileModal = document.getElementById('editProfileModal');
const modalOverlay = document.getElementById('modalOverlay');
const modalClose = document.getElementById('modalClose');
const cancelBtn = document.getElementById('cancelBtn');
const saveBtn = document.getElementById('saveBtn');
const avatarUploadBtn = document.getElementById('avatarUploadBtn');
const avatarInput = document.getElementById('avatarInput');
const editAvatarPreview = document.getElementById('editAvatarPreview');
const editDisplayName = document.getElementById('editDisplayName');
const editEmail = document.getElementById('editEmail');

let selectedAvatarFile = null;

// Open modal
editProfileBtn?.addEventListener('click', () => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData) return;

    // Pre-fill form with current data
    const displayName = userData.full_name || userData.name || userData.email.split('@')[0];
    editDisplayName.value = displayName;
    editEmail.value = userData.email;
    
    // Update character counter
    updateCharCounter();
    
    // Set avatar preview
    const avatarUrl = userData.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128`;
    editAvatarPreview.src = avatarUrl;
    
    editProfileModal.classList.add('active');
    document.body.style.overflow = 'hidden';
});

// Update character counter
function updateCharCounter() {
    const charCount = document.getElementById('charCount');
    if (charCount) {
        charCount.textContent = editDisplayName.value.length;
    }
}

// Listen for input changes to update counter
editDisplayName?.addEventListener('input', updateCharCounter);

// Update navbar with new user data
function updateNavbar() {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData) return;

    const userProfile = document.querySelector('.user-profile');
    const userName = document.querySelector('.user-name');
    const userAvatar = document.querySelector('.user-avatar img');
    const userEmail = document.querySelector('.dropdown-email');

    if (userProfile) {
        const displayName = userData.full_name || userData.name || userData.email.split('@')[0];
        const avatarUrl = userData.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128`;

        if (userName) {
            userName.textContent = displayName;
        }

        if (userAvatar) {
            userAvatar.src = avatarUrl;
            userAvatar.alt = displayName;
            userAvatar.onerror = function() {
                this.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=6366f1&color=fff&size=128`;
            };
        }

        if (userEmail) {
            userEmail.textContent = userData.email;
        }
    }
}

// Close modal functions
function closeModal() {
    editProfileModal.classList.remove('active');
    document.body.style.overflow = '';
    selectedAvatarFile = null;
    avatarInput.value = '';
}

modalOverlay?.addEventListener('click', closeModal);
modalClose?.addEventListener('click', closeModal);
cancelBtn?.addEventListener('click', closeModal);

// Close on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editProfileModal.classList.contains('active')) {
        closeModal();
    }
});

// Avatar upload
avatarUploadBtn?.addEventListener('click', () => {
    avatarInput.click();
});

avatarInput?.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
        alert('L\'image ne doit pas dépasser 2MB.');
        return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
        alert('Veuillez sélectionner une image valide.');
        return;
    }

    selectedAvatarFile = file;
    
    // Preview the image
    const reader = new FileReader();
    reader.onload = (e) => {
        editAvatarPreview.src = e.target.result;
    };
    reader.readAsDataURL(file);
});

// Save profile
saveBtn?.addEventListener('click', async () => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!userData) return;

    const newDisplayName = editDisplayName.value.trim();
    if (!newDisplayName) {
        alert('Veuillez entrer un nom d\'affichage.');
        return;
    }
    
    if (newDisplayName.length > 20) {
        alert('Le nom d\'affichage ne doit pas dépasser 20 caractères.');
        return;
    }

    try {
        // Prepare updates for Supabase
        const updates = {
            data: {
                full_name: newDisplayName,
                name: newDisplayName
            }
        };

        // If avatar was changed, include it in the update
        if (selectedAvatarFile) {
            const reader = new FileReader();
            reader.onload = async (e) => {
                const avatarDataUrl = e.target.result;
                updates.data.avatar_url = avatarDataUrl;

                // Update user metadata in Supabase
                const { error: updateError } = await supabaseProfile.auth.updateUser(updates);
                
                if (updateError) {
                    console.error('Error updating profile:', updateError);
                    alert('Erreur lors de la mise à jour du profil.');
                    return;
                }

                // Update localStorage
                userData.full_name = newDisplayName;
                userData.name = newDisplayName;
                userData.avatar_url = avatarDataUrl;
                localStorage.setItem('user', JSON.stringify(userData));
                
                // Update profile display
                document.getElementById('profileName').textContent = newDisplayName;
                document.getElementById('profileAvatar').src = avatarDataUrl;
                
                closeModal();
                alert('Profil mis à jour avec succès! ✨');
                
                // Update navbar
                updateNavbar();
            };
            reader.readAsDataURL(selectedAvatarFile);
        } else {
            // Update user metadata in Supabase (without avatar)
            const { error: updateError } = await supabaseProfile.auth.updateUser(updates);
            
            if (updateError) {
                console.error('Error updating profile:', updateError);
                alert('Erreur lors de la mise à jour du profil.');
                return;
            }

            // Update localStorage
            userData.full_name = newDisplayName;
            userData.name = newDisplayName;
            localStorage.setItem('user', JSON.stringify(userData));
            
            // Update profile display
            document.getElementById('profileName').textContent = newDisplayName;
            
            closeModal();
            alert('Profil mis à jour avec succès! ✨');
            
            // Update navbar
            updateNavbar();
        }

    } catch (error) {
        console.error('Error saving profile:', error);
        alert('Erreur lors de la sauvegarde du profil.');
    }
});
