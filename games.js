// Supabase Configuration
const supabaseUrl = 'https://qoudtflwwutwqwbggyjj.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFvdWR0Zmx3d3V0d3F3YmdneWpqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk5MTE0NzgsImV4cCI6MjA5NTQ4NzQ3OH0.kP5qmi3zTEVBYFKhLmQhgywv7A0PuB1ihlr5l4FhbUA';
const supabaseClient = supabase.createClient(supabaseUrl, supabaseKey);

let games = [];
let currentGames = [];
let currentPage = 1;
const itemsPerPage = 50;
const gamesGrid = document.getElementById('gamesGrid');
const searchInput = document.getElementById('searchInput');
const modal = document.getElementById('downloadModal');
const modalClose = document.querySelector('.modal-close');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const paginationNumbers = document.getElementById('paginationNumbers');
let steamUpdateTimeout = null;
let searchTimeout = null;

document.addEventListener('DOMContentLoaded', async () => {
    await fetchGames();
    initEventListeners();
});

async function fetchGames() {
    try {
        const { data, error } = await supabaseClient.from('games').select('*');

        if (error) {
            console.error('Error fetching games:', error);
            gamesGrid.innerHTML = '<div class="loading">Erreur de chargement des jeux. Vérifiez la console pour plus de détails.</div>';
            return;
        }

        console.log('Games fetched:', data);

        if (data && data.length > 0) {
            // Sort games by created_at (most recent first) or by id as fallback
            const sortedData = data.sort((a, b) => {
                if (a.created_at && b.created_at) {
                    return new Date(b.created_at) - new Date(a.created_at);
                }
                return b.id - a.id;
            });

            // Fetch Steam details for each game to get proper images, titles, descriptions and tags
            const gamesWithSteamData = await Promise.all(sortedData.map(async (game) => {
                try {
                    const response = await fetch(`https://corsproxy.io/?${encodeURIComponent(`https://store.steampowered.com/api/appdetails?appids=${game.steam_app_id}`)}`);
                    const steamData = await response.json();
                    
                    let imageUrl = `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.steam_app_id}/header.jpg`;
                    let title = `Jeu Steam (${game.steam_app_id})`;
                    let description = "Description non disponible";
                    let tags = ["Steam"];
                    
                    if (steamData[game.steam_app_id] && steamData[game.steam_app_id].success) {
                        const appDetails = steamData[game.steam_app_id].data;
                        imageUrl = appDetails.header_image;
                        title = appDetails.name;
                        description = appDetails.short_description || appDetails.description || "Description non disponible";
                        
                        // Fetch community tags from Steam Store page
                        try {
                            const storePageResponse = await fetch(`https://corsproxy.io/?${encodeURIComponent(`https://store.steampowered.com/app/${game.steam_app_id}/?l=french`)}`);
                            const storePageHtml = await storePageResponse.text();
                            
                            const patterns = [
                                /popular_tags">([\s\S]*?)<\/div>/g,
                                /class="app_tag"[^>]*>([^<]+)</g,
                                /data-tooltip="([^"]+)"/g
                            ];
                            
                            const excludedWords = ['modal', 'class', 'href', 'data-', 'steam', 'workshop', 'cloud', 'remote', 'partage', 'cartes', 'compatibilité', 'contrôleurs'];
                            let communityTags = [];
                            
                            for (const pattern of patterns) {
                                let match;
                                pattern.lastIndex = 0;
                                while ((match = pattern.exec(storePageHtml)) !== null) {
                                    let tag = match[1];
                                    if (tag) {
                                        tag = tag.trim();
                                        tag = tag.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, '');
                                        
                                        const isExcluded = excludedWords.some(word => tag.toLowerCase().includes(word));
                                        const isValidLength = tag.length > 2 && tag.length < 50;
                                        const isNotDuplicate = !communityTags.includes(tag);
                                        
                                        if (tag && isValidLength && isNotDuplicate && !isExcluded) {
                                            communityTags.push(tag);
                                        }
                                    }
                                }
                            }
                            
                            if (communityTags.length > 0) {
                                tags = communityTags.slice(0, 5);
                            }
                        } catch (tagErr) {
                            console.error('Error fetching community tags:', tagErr);
                        }
                    }
                    
                    return {
                        id: game.id,
                        title: title,
                        description: description,
                        image: imageUrl,
                        tags: tags,
                        download_links: game.download_links || [{ name: "Steam Store", url: `https://store.steampowered.com/app/${game.steam_app_id}` }],
                        steam_app_id: game.steam_app_id,
                        needs_steam_fetch: false
                    };
                } catch (err) {
                    console.error('Error fetching Steam data for', game.steam_app_id, err);
                    return {
                        id: game.id,
                        title: `Jeu Steam (${game.steam_app_id})`,
                        description: "Description non disponible",
                        image: `https://cdn.cloudflare.steamstatic.com/steam/apps/${game.steam_app_id}/header.jpg`,
                        tags: ["Steam"],
                        download_links: game.download_links || [{ name: "Steam Store", url: `https://store.steampowered.com/app/${game.steam_app_id}` }],
                        steam_app_id: game.steam_app_id,
                        needs_steam_fetch: false
                    };
                }
            }));

            games = gamesWithSteamData;
            
            console.log('Processed games:', games);
            generateFilterButtons();
            loadGames(games);
        } else {
            gamesGrid.innerHTML = '<div class="loading">Aucun jeu disponible dans la base de données.</div>';
        }
    } catch (error) {
        console.error('Error:', error);
        gamesGrid.innerHTML = '<div class="loading">Erreur de connexion à la base de données.</div>';
    }
}

function generateFilterButtons() {
    const allTags = new Set();
    games.forEach(game => {
        if (game.tags) {
            game.tags.forEach(tag => allTags.add(tag));
        }
    });

    const uniqueTags = Array.from(allTags).sort();
    const filterSelect = document.getElementById('filterSelect');
    
    if (filterSelect) {
        filterSelect.innerHTML = '<option value="all">✨ Tous les jeux</option>';

        uniqueTags.forEach(tag => {
            const option = document.createElement('option');
            option.value = tag;
            option.textContent = tag;
            filterSelect.appendChild(option);
        });

        attachFilterListeners();
    }
}

function loadGames(gamesToLoad) {
    currentGames = gamesToLoad;
    currentPage = 1;
    renderGames();
    renderPagination();
}

function renderGames() {
    gamesGrid.innerHTML = '';
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const gamesToShow = currentGames.slice(startIndex, endIndex);

    if (gamesToShow.length === 0) {
        gamesGrid.innerHTML = '<div class="loading">Aucun jeu trouvé.</div>';
        return;
    }

    gamesToShow.forEach(game => {
        const card = createGameCard(game);
        gamesGrid.appendChild(card);
    });

    // Setup Intersection Observer for animation
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                // Add staggered delay for each card
                setTimeout(() => {
                    entry.target.classList.add('visible');
                }, index * 50);
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    // Observe all game cards
    document.querySelectorAll('.game-card').forEach(card => {
        observer.observe(card);
    });
}

function renderPagination() {
    const totalPages = Math.ceil(currentGames.length / itemsPerPage);
    paginationNumbers.innerHTML = '';

    if (totalPages <= 1) {
        prevBtn.disabled = true;
        nextBtn.disabled = true;
        return;
    }

    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;

    for (let i = 1; i <= totalPages; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = 'pagination-number';
        pageBtn.textContent = i;
        pageBtn.disabled = i === currentPage;
        pageBtn.addEventListener('click', () => {
            currentPage = i;
            renderGames();
            renderPagination();
            window.scrollTo({ top: 0, behavior: 'auto' });
        });
        paginationNumbers.appendChild(pageBtn);
    }
}

function createGameCard(game) {
    const card = document.createElement('div');
    card.className = 'game-card';
    card.setAttribute('data-game-id', game.id);
    card.style.cursor = 'pointer';

    const tagsHtml = game.tags?.length 
        ? game.tags.map(tag => `<span class="game-tag">${tag}</span>`).join('')
        : '';

    const imageHtml = game.image 
        ? `<img src="${game.image}" alt="${game.title}" draggable="false" onerror="this.style.display='none'; this.parentElement.style.background='linear-gradient(135deg, var(--primary) 0.2, var(--secondary) 0.2)'; this.parentElement.querySelector('.no-image-placeholder').style.display='flex';"><div class="no-image-placeholder" style="display:none;">🎮</div>`
        : `<div class="no-image-placeholder">🎮</div>`;

    // Clean title to remove promotional text
    const cleanTitle = game.title
        .replace(/-?\s*Économisez\s+\d+\s*%\s+sur\s+/gi, '')
        .replace(/-?\s*Save\s+\d+\s*%\s+on\s+/gi, '')
        .replace(/-?\s*\d+\s*%\s*(off|réduction|promo|promotion|soldes?|deal|offer|discount|sale)\s*/gi, '')
        .replace(/::?\s*Steam.*$/gi, '')
        .replace(/sur Steam.*$/gi, '')
        .replace(/on Steam.*$/gi, '')
        .replace(/\[.*?\]/g, '')
        .replace(/\(.*?\)/g, '')
        .replace(/^\s*-\s*/, '')
        .replace(/\s*-\s*$/, '')
        .trim();

    card.innerHTML = `
        <div class="game-image">
            ${imageHtml}
        </div>
        <div class="game-content">
            <h3 class="game-title">${cleanTitle}</h3>
        </div>
    `;
    return card;
}

function normalizeString(str) {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function searchGames(query) {
    const normalizedQuery = normalizeString(query);
    const filteredGames = games.filter(game => 
        normalizeString(game.title).includes(normalizedQuery) ||
        normalizeString(game.description).includes(normalizedQuery) ||
        (game.tags && game.tags.some(tag => normalizeString(tag).includes(normalizedQuery)))
    );
    currentGames = filteredGames;
    currentPage = 1;
    renderGames();
    renderPagination();
}

function filterGames(category) {
    if (category === 'all') {
        currentGames = games;
        currentPage = 1;
        renderGames();
        renderPagination();
    } else {
        const filteredGames = games.filter(game => 
            game.tags && game.tags.some(tag => tag.toLowerCase().includes(category.toLowerCase()))
        );
        currentGames = filteredGames;
        currentPage = 1;
        renderGames();
        renderPagination();
    }
}

function openModal(gameId) {
    const game = games.find(g => g.id === gameId);
    if (game) {
        document.getElementById('modalTitle').textContent = game.title;
        document.getElementById('modalDescription').textContent = game.description;
        document.getElementById('modalImage').src = game.image;
        document.getElementById('modalImage').alt = game.title;
        
        // Hide release date and developer since we don't have them from database
        document.getElementById('modalReleaseDate').style.display = 'none';
        document.getElementById('modalDeveloper').style.display = 'none';
        
        // Display tags
        const tagsContainer = document.getElementById('modalTags');
        if (game.tags && game.tags.length > 0) {
            tagsContainer.innerHTML = game.tags.map(tag => `<span class="modal-tag">${tag}</span>`).join('');
        } else {
            tagsContainer.innerHTML = '';
        }
        
        // Generate download links from database
        const linksContainer = document.getElementById('downloadLinksContainer');
        linksContainer.innerHTML = '';
        
        if (game.download_links && game.download_links.length > 0) {
            game.download_links.forEach((link, index) => {
                const downloadLink = document.createElement('a');
                downloadLink.href = link.url;
                downloadLink.target = '_blank';
                downloadLink.className = 'download-link custom-link';
                downloadLink.innerHTML = `
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    ${link.name || `Lien ${index + 1}`}
                `;
                linksContainer.appendChild(downloadLink);
            });
        } else {
            linksContainer.innerHTML = '<p style="color: var(--text-muted);">Aucun lien de téléchargement disponible</p>';
        }
        
        modal.classList.add('active');
    }
}

function closeModal() {
    modal.classList.remove('active');
}

function attachFilterListeners() {
    const filterSelect = document.getElementById('filterSelect');
    if (filterSelect) {
        filterSelect.addEventListener('change', (e) => {
            filterGames(e.target.value);
        });
    }
}

function initEventListeners() {
    searchInput.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            searchGames(e.target.value);
        }, 300);
    });

    gamesGrid.addEventListener('click', (e) => {
        const gameCard = e.target.closest('.game-card');
        if (gameCard) {
            const gameId = gameCard.getAttribute('data-game-id');
            window.location.href = `game-detail.html?id=${gameId}`;
        }
    });

    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderGames();
            renderPagination();
            window.scrollTo({ top: 0, behavior: 'auto' });
        }
    });

    nextBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(currentGames.length / itemsPerPage);
        if (currentPage < totalPages) {
            currentPage++;
            renderGames();
            renderPagination();
            window.scrollTo({ top: 0, behavior: 'auto' });
        }
    });

    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });
}
