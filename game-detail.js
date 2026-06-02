// Supabase Configuration
const supabaseUrl = 'https://qoudtflwwutwqwbggyjj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvdWR0Zmx3d3V0d3F3YmdneWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MTE0NzgsImV4cCI6MjA5NTQ4NzQ3OH0.kP5qmi3zTEVBYFKhLmQhgywv7A0PuB1ihlr5l4FhbUA';
const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);

const gameDetailContainer = document.getElementById('gameDetailContainer');
const videoModal = document.getElementById('videoModal');
const videoFrame = document.getElementById('videoFrame');
const modalClose = document.querySelector('.modal-close');
const fullscreenImage = document.getElementById('fullscreenImage');
const expandedImage = document.getElementById('expandedImage');
const prevImageBtn = document.getElementById('prevImage');
const nextImageBtn = document.getElementById('nextImage');
const screenshotsSection = document.getElementById('screenshotsSection');
const screenshotsGrid = document.getElementById('screenshotsGrid');
const requirementsSection = document.getElementById('requirementsSection');
const minRequirements = document.getElementById('minRequirements');
const recRequirements = document.getElementById('recRequirements');

let currentScreenshots = [];
let currentImageIndex = 0;

document.addEventListener('DOMContentLoaded', async () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    await loadGameDetail();
    initVideoModal();
    initImageModal();
});

async function loadGameDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const gameId = urlParams.get('id');

    if (!gameId) {
        gameDetailContainer.innerHTML = '<div class="loading">❌ ID de jeu non trouvé</div>';
        return;
    }

    try {
        const { data, error } = await supabaseClient.from('games').select('*').eq('id', gameId).single();

        if (error) {
            console.error('Error fetching game:', error);
            gameDetailContainer.innerHTML = '<div class="loading">Erreur de chargement du jeu. Vérifiez la console pour plus de détails.</div>';
            return;
        }

        if (!data) {
            gameDetailContainer.innerHTML = '<div class="loading">❌ Jeu non trouvé</div>';
            return;
        }

        // Fetch download links from download_links table
        let downloadLinks = [];
        try {
            const { data: linksData, error: linksError } = await supabaseClient
                .from('download_links')
                .select('*')
                .eq('game_id', gameId);
            
            if (!linksError && linksData && linksData.length > 0) {
                downloadLinks = linksData.map(link => ({
                    name: link.host || 'Télécharger',
                    url: link.url
                }));
            }
        } catch (err) {
            console.error('Error fetching download links:', err);
        }

        let gameData = {
            id: data.id,
            title: data.title,
            description: data.description,
            image: data.image,
            tags: data.tags || [],
            download_links: downloadLinks,
            steam_app_id: data.steam_app_id,
            trailer_url: null,
            release_date: null,
            developer: null,
            publisher: null,
            screenshots: [],
            pc_requirements: { minimum: null, recommended: null },
            created_at: data.created_at
        };

        try {
            const response = await fetch(`https://corsproxy.io/?${encodeURIComponent(`https://store.steampowered.com/api/appdetails?appids=${data.steam_app_id}`)}`);
            const steamData = await response.json();
            
            console.log('Steam API response for', data.steam_app_id, ':', steamData);
            
            if (steamData[data.steam_app_id] && steamData[data.steam_app_id].success) {
                const appDetails = steamData[data.steam_app_id].data;
                console.log('AppDetails for', data.steam_app_id, ':', appDetails);
                
                // Fetch only community tags from Steam Store page
                let communityTags = [];
                try {
                    const storePageResponse = await fetch(`https://corsproxy.io/?${encodeURIComponent(`https://store.steampowered.com/app/${data.steam_app_id}/?l=french`)}`);
                    const storePageHtml = await storePageResponse.text();
                    
                    console.log('Store page HTML length:', storePageHtml.length);
                    
                    // Try to extract popular tags from the HTML
                    const patterns = [
                        /popular_tags">([\s\S]*?)<\/div>/g,
                        /class="app_tag"[^>]*>([^<]+)</g,
                        /data-tooltip="([^"]+)"/g
                    ];
                    
                    const excludedWords = ['modal', 'class', 'href', 'data-', 'steam', 'workshop', 'cloud', 'remote', 'partage', 'cartes', 'compatibilité', 'contrôleurs'];
                    
                    for (const pattern of patterns) {
                        let match;
                        pattern.lastIndex = 0;
                        while ((match = pattern.exec(storePageHtml)) !== null) {
                            let tag = match[1];
                            if (tag) {
                                tag = tag.trim();
                                // Clean up common HTML entities
                                tag = tag.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, '');
                                
                                // Filter out technical categories and HTML elements
                                const isExcluded = excludedWords.some(word => tag.toLowerCase().includes(word));
                                const isValidLength = tag.length > 2 && tag.length < 50;
                                const isNotDuplicate = !communityTags.includes(tag);
                                
                                if (tag && isValidLength && isNotDuplicate && !isExcluded) {
                                    communityTags.push(tag);
                                }
                            }
                        }
                    }
                    
                    console.log('Extracted community tags:', communityTags);
                } catch (tagErr) {
                    console.error('Error fetching popular tags:', tagErr);
                }
                
                const steamDataTags = communityTags.slice(0, 5);
                
                console.log('Community tags (max 5):', steamDataTags);
                console.log('Original tags from DB:', gameData.tags);
                
                gameData.title = gameData.title || appDetails.name;
                gameData.description = gameData.description || (appDetails.short_description || appDetails.description || "Description non disponible");
                gameData.image = appDetails.header_image;
                // Use Steam tags/genres, combine with DB tags if they exist
                const allTags = [...new Set([...steamDataTags, ...(gameData.tags || [])])];
                gameData.tags = allTags.length > 0 ? allTags : gameData.tags;
                
                console.log('Final tags after update:', gameData.tags);
                
                // Get trailer URL
                if (appDetails.movies && appDetails.movies.length > 0) {
                    const trailer = appDetails.movies[0];
                    // Construct MP4 URL from Steam trailer ID
                    const trailerId = trailer.id;
                    gameData.trailer_url = `https://video.akamai.steamstatic.com/store_trailers/${trailerId}/movie480.mp4`;
                }
                
                // Get release date
                if (appDetails.release_date && appDetails.release_date.date) {
                    gameData.release_date = appDetails.release_date.date;
                }
                
                // Get developer and publisher
                if (appDetails.developers && appDetails.developers.length > 0) {
                    gameData.developer = appDetails.developers[0];
                }
                if (appDetails.publishers && appDetails.publishers.length > 0) {
                    gameData.publisher = appDetails.publishers[0];
                }

                // Get screenshots
                if (appDetails.screenshots && appDetails.screenshots.length > 0) {
                    gameData.screenshots = appDetails.screenshots.slice(0, 8).map(s => s.path_full);
                }

                // Get PC requirements
                if (appDetails.pc_requirements) {
                    gameData.pc_requirements.minimum = appDetails.pc_requirements.minimum || null;
                    gameData.pc_requirements.recommended = appDetails.pc_requirements.recommended || null;
                }

            }
        } catch (err) {
            console.error('Error fetching Steam details:', err);
            if (!gameData.image) {
                gameData.image = `https://cdn.cloudflare.steamstatic.com/steam/apps/${data.steam_app_id}/header.jpg`;
            }
            if (!gameData.download_links || gameData.download_links.length === 0) {
                gameData.download_links = [{ name: "Steam Store", url: `https://store.steampowered.com/app/${data.steam_app_id}` }];
            }
        }

        renderGameDetail(gameData);
        renderScreenshots(gameData);
        renderRequirements(gameData);
    } catch (error) {
        console.error('Error:', error);
        gameDetailContainer.innerHTML = '<div class="loading">Erreur de connexion à la base de données.</div>';
    }
}

function renderGameDetail(game) {
    const tagsHtml = game.tags?.length 
        ? game.tags.map(tag => `<span class="game-detail-tag">${tag}</span>`).join('')
        : '<span class="game-detail-tag">Non spécifié</span>';

    const downloadLinksHtml = game.download_links?.length 
        ? game.download_links.map(link => `
            <a href="${link.url}" target="_blank" class="game-detail-download-link">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                    <polyline points="7 10 12 15 17 10"></polyline>
                    <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                ${link.name || 'Télécharger'}
            </a>
        `).join('')
        : '<p style="color: var(--text-muted);">Aucun lien de téléchargement disponible</p>';
    
    // Format date d'ajout
    let addedDate = 'Non spécifié';
    if (game.created_at) {
        const date = new Date(game.created_at);
        addedDate = date.toLocaleDateString('fr-FR', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric' 
        });
    }
    
    // Cover image (vertical)
    const coverImage = game.image || `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.steam_app_id}/header.jpg`;

    gameDetailContainer.innerHTML = `
        <div class="game-detail-top-bar">
            <a href="games.html" class="back-button">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 12H5"></path>
                    <polyline points="12 19 5 12 12 5"></polyline>
                </svg>
                Retour aux jeux
            </a>
            <span class="game-detail-added-date">Ajouté le ${addedDate}</span>
        </div>
        
        <div class="game-banner">
            ${game.trailer_url ? `
                <video controls autoplay muted loop playsinline style="width: 100%; height: 100%; object-fit: cover;">
                    <source src="${game.trailer_url}" type="video/mp4">
                </video>
            ` : `
                <img src="${game.image}" alt="${game.title}" onerror="this.style.display='none'; this.parentElement.style.background='linear-gradient(135deg, var(--primary) 0.2, var(--secondary) 0.2)';">
            `}
        </div>
        
        <div class="game-info">
            <div class="game-detail-header">
                <h1 class="game-detail-title">${game.title}</h1>
            </div>
            
            <div class="game-meta-info">
                <div class="game-meta-item">
                    <span class="game-meta-label">Développeur</span>
                    <span class="game-meta-value">${game.developer || 'Non spécifié'}</span>
                </div>
                <div class="game-meta-item">
                    <span class="game-meta-label">Éditeur</span>
                    <span class="game-meta-value">${game.publisher || 'Non spécifié'}</span>
                </div>
                <div class="game-meta-item">
                    <span class="game-meta-label">Date de sortie</span>
                    <span class="game-meta-value">${game.release_date || 'Non spécifié'}</span>
                </div>
                <div class="game-meta-item">
                    <span class="game-meta-label">Steam ID</span>
                    <span class="game-meta-value">${game.steam_app_id}</span>
                </div>
            </div>
            
            <p class="game-detail-description">${game.description}</p>
            
            <div class="game-detail-tags">
                ${tagsHtml}
            </div>
            
            <div class="game-detail-download-section">
                <h3>Liens de téléchargement</h3>
                <div class="game-detail-download-links">
                    ${downloadLinksHtml}
                </div>
            </div>
        </div>
    `;
}

function openVideoModal(videoUrl) {
    videoFrame.src = videoUrl;
    videoModal.classList.add('active');
}

function closeVideoModal() {
    videoFrame.src = '';
    videoModal.classList.remove('active');
}

function initVideoModal() {
    modalClose.addEventListener('click', closeVideoModal);
    videoModal.addEventListener('click', (e) => {
        if (e.target === videoModal) closeVideoModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && videoModal.classList.contains('active')) {
            closeVideoModal();
        }
    });
}

function initImageModal() {
    fullscreenImage.addEventListener('click', (e) => {
        if (e.target === fullscreenImage) closeFullscreenImage();
    });

    prevImageBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigateImage(-1);
    });

    nextImageBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        navigateImage(1);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && fullscreenImage.classList.contains('active')) {
            closeFullscreenImage();
        }
        if (e.key === 'ArrowLeft' && fullscreenImage.classList.contains('active')) {
            navigateImage(-1);
        }
        if (e.key === 'ArrowRight' && fullscreenImage.classList.contains('active')) {
            navigateImage(1);
        }
    });
}

function openImageModal(imageUrl, index = 0) {
    currentImageIndex = index;
    expandedImage.src = imageUrl;
    fullscreenImage.classList.add('active');
    
    // Force reflow et déclenche l'animation
    expandedImage.style.animation = 'none';
    expandedImage.offsetHeight; // Force reflow
    expandedImage.style.animation = 'imageAppear 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)';
    
    updateNavButtons();
}

function closeFullscreenImage() {
    expandedImage.src = '';
    fullscreenImage.classList.remove('active');
}

function navigateImage(direction) {
    currentImageIndex += direction;
    if (currentImageIndex < 0) {
        currentImageIndex = currentScreenshots.length - 1;
    } else if (currentImageIndex >= currentScreenshots.length) {
        currentImageIndex = 0;
    }
    expandedImage.src = currentScreenshots[currentImageIndex];
    
    // Déclenche l'animation selon la direction
    expandedImage.style.animation = 'none';
    expandedImage.offsetHeight; // Force reflow
    if (direction === 1) {
        expandedImage.style.animation = 'imageSlide 0.4s ease-out';
    } else {
        expandedImage.style.animation = 'imageSlideLeft 0.4s ease-out';
    }
    
    updateNavButtons();
}

function updateNavButtons() {
    prevImageBtn.style.display = currentScreenshots.length > 1 ? 'flex' : 'none';
    nextImageBtn.style.display = currentScreenshots.length > 1 ? 'flex' : 'none';
}

function renderScreenshots(game) {
    if (!game.screenshots || game.screenshots.length === 0) {
        screenshotsSection.style.display = 'none';
        return;
    }

    currentScreenshots = game.screenshots;
    screenshotsSection.style.display = 'block';
    screenshotsGrid.innerHTML = game.screenshots.map((screenshot, index) => `
        <div class="screenshot-item" onclick="openImageModal('${screenshot}', ${index})">
            <img src="${screenshot}" alt="Screenshot ${index + 1}" loading="lazy">
            <div class="screenshot-overlay">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    <line x1="11" y1="8" x2="11" y2="14"></line>
                    <line x1="8" y1="11" x2="14" y2="11"></line>
                </svg>
            </div>
        </div>
    `).join('');
}

function renderRequirements(game) {
    if (!game.pc_requirements || (!game.pc_requirements.minimum && !game.pc_requirements.recommended)) {
        requirementsSection.style.display = 'none';
        return;
    }

    requirementsSection.style.display = 'block';

    if (game.pc_requirements.minimum) {
        minRequirements.innerHTML = formatRequirements(game.pc_requirements.minimum);
    } else {
        minRequirements.innerHTML = '<p style="color: var(--text-muted);">Non disponible</p>';
    }

    if (game.pc_requirements.recommended) {
        recRequirements.innerHTML = formatRequirements(game.pc_requirements.recommended);
    } else {
        recRequirements.innerHTML = '<p style="color: var(--text-muted);">Non disponible</p>';
    }
}

function formatRequirements(requirementsText) {
    if (!requirementsText) return '<p style="color: var(--text-muted);">Non disponible</p>';
    
    // Convert HTML to formatted text
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = requirementsText;
    
    // Replace <br> and <li> with proper formatting
    let formatted = tempDiv.innerHTML
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/li>/gi, '\n')
        .replace(/<li>/gi, '• ')
        .replace(/<[^>]*>/g, '')
        .replace(/\n\n+/g, '\n\n')
        .trim();
    
    // Split into paragraphs
    const paragraphs = formatted.split('\n\n').map(p => {
        const lines = p.split('\n').filter(line => line.trim());
        return lines.map(line => `<p style="margin-bottom: 8px; color: var(--text-muted);">${line}</p>`).join('');
    });
    
    return paragraphs.join('');
}
