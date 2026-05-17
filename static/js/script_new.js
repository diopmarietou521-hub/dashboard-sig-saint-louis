// Auth management
let isLoggedIn = false;
let map;
let markers;

// Check login status on page load
window.addEventListener('load', () => {
    checkLoginStatus();
});

// Check if user is logged in
function checkLoginStatus() {
    const user = localStorage.getItem('pastef_user');
    if (user) {
        isLoggedIn = true;
        showDashboard();
        showView('carte');
        loadData();
    } else {
        showLogin();
    }
}

// Show login page
function showLogin() {
    document.getElementById('login-page').style.display = 'flex';
    document.getElementById('dashboard').style.display = 'none';
}

// Show dashboard
function showDashboard() {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('dashboard').style.display = 'flex';
}

// Login form handler
document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    // Simple authentication (in production, this should be server-side)
    if (username && password) {
        localStorage.setItem('pastef_user', JSON.stringify({ username, loginTime: Date.now() }));
        isLoggedIn = true;
        showDashboard();
        showView('carte');
        loadData();
        showNotification('Connexion réussie !', 'success');
    } else {
        showNotification('Veuillez saisir vos identifiants', 'error');
    }
});

// Logout handler
document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('pastef_user');
    isLoggedIn = false;
    showLogin();
    showNotification('Déconnexion réussie', 'success');
});

// Initialize map only when dashboard is shown
function initMap() {
    if (map) return; // Don't reinitialize

    map = L.map('map').setView([16.0, -16.49], 11);

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Add marker cluster group
    markers = L.markerClusterGroup();
    map.addLayer(markers);

    console.log('Map initialized');
}

// Store data
let allData = [];
let filteredData = [];

// Navigation
function showView(viewId) {
    // Hide all views
    document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
    // Remove active class from nav items
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));

    // Show selected view
    document.getElementById(viewId + '-view').classList.add('active');
    // Add active class to corresponding nav item
    document.querySelector(`[data-view="${viewId}"]`).classList.add('active');

    // Update page title
    const titles = {
        carte: 'Carte Interactive',
        dashboard: 'Dashboard',
        visites: 'Gestion des Visites',
        ventes: 'Gestion des Ventes',
        activites: 'Gestion des Activités'
    };
    document.querySelector('.page-title').textContent = titles[viewId] || 'Dashboard SIG';

    // Initialize map if switching to map view
    if (viewId === 'carte') {
        setTimeout(() => {
            initMap();
            if (map) map.invalidateSize();
        }, 100);
    }
}

// Fetch data
async function loadData() {
    if (!isLoggedIn) return;

    try {
        const response = await fetch('/api/data');
        const result = await response.json();
        allData = result.data;
        filteredData = [...allData];
        console.log('Data loaded:', allData);
        displayMarkers(filteredData);
        updateStats(filteredData);
        populateSelects();
    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Erreur lors du chargement des données', 'error');
    }
}

// Display markers
function displayMarkers(data) {
    if (!markers) return;

    markers.clearLayers();

    data.forEach(item => {
        const lat = parseFloat(item.latitude);
        const lng = parseFloat(item.longitude);

        if (!isNaN(lat) && !isNaN(lng)) {
            const marker = L.marker([lat, lng]);
            marker.bindPopup(`
                <div style="font-family: Inter, sans-serif; max-width: 200px;">
                    <h3 style="margin: 0 0 8px 0; color: #007A33; font-size: 16px;">${item.quartier}</h3>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Population:</strong> ${item.population.toLocaleString()}</p>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Type:</strong> ${item.urbain_rural}</p>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Cartes vendues:</strong> ${item.cartes_vendues}</p>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Montant:</strong> ${item.montant.toLocaleString()} FCFA</p>
                </div>
            `);
            markers.addLayer(marker);
        }
    });

    // Fit bounds to markers
    if (data.length > 0) {
        const group = new L.featureGroup(markers.getLayers());
        map.fitBounds(group.getBounds().pad(0.1));
    }

    console.log(`Displayed ${markers.getLayers().length} markers`);
}

// Update stats
function updateStats(data) {
    if (!data || data.length === 0) return;

    // Population totale
    const popTotal = data.reduce((sum, item) => sum + item.population, 0);
    document.getElementById('pop-total-value').textContent = popTotal.toLocaleString();

    // Nombre de quartiers
    const quartiersTotal = new Set(data.map(item => item.quartier)).size;
    document.getElementById('quartiers-total-value').textContent = quartiersTotal;

    // Cartes vendues
    const cartesVendues = data.reduce((sum, item) => sum + item.cartes_vendues, 0);
    document.getElementById('cartes-vendues-value').textContent = cartesVendues.toLocaleString();

    // Montant total
    const montantTotal = data.reduce((sum, item) => sum + item.montant, 0);
    document.getElementById('montant-total-value').textContent = montantTotal.toLocaleString();

    // Update sidebar stats
    document.getElementById('sidebar-pop').textContent = popTotal.toLocaleString();
    document.getElementById('sidebar-quartiers').textContent = quartiersTotal;
    document.getElementById('sidebar-ventes').textContent = cartesVendues.toLocaleString();

    // Couverture (simplifiée)
    const visites = data.filter(item => item.visite).length;
    const couverture = quartiersTotal > 0 ? Math.round((visites / quartiersTotal) * 100) : 0;
    document.getElementById('sidebar-couverture').textContent = `${couverture}%`;
}

// Populate select elements
function populateSelects() {
    const quartiers = [...new Set(allData.map(item => item.quartier))].sort();

    const selects = ['visite-quartier', 'vente-quartier', 'activite-quartier'];
    selects.forEach(selectId => {
        const select = document.getElementById(selectId);
        if (select) {
            select.innerHTML = '<option value="">Sélectionner quartier</option>';
            quartiers.forEach(quartier => {
                const option = document.createElement('option');
                option.value = quartier;
                option.textContent = quartier;
                select.appendChild(option);
            });
        }
    });
}

// Apply filters
function applyFilters() {
    const typeFilter = document.getElementById('filter-type').value;
    const popMin = parseInt(document.getElementById('filter-pop-min').value) || 0;
    const popMax = parseInt(document.getElementById('filter-pop-max').value) || Infinity;

    filteredData = allData.filter(item => {
        const matchesType = typeFilter === 'all' || item.urbain_rural.toLowerCase() === typeFilter;
        const matchesPop = item.population >= popMin && item.population <= popMax;
        return matchesType && matchesPop;
    });

    displayMarkers(filteredData);
    updateStats(filteredData);
    if (map) map.invalidateSize();
}

// Navigation event listeners
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        const viewId = btn.getAttribute('data-view');
        showView(viewId);
    });
});

// Filter event listeners
document.getElementById('apply-filters').addEventListener('click', applyFilters);

// Refresh data
document.getElementById('refresh-data').addEventListener('click', () => {
    loadData();
    // Add loading animation
    const btn = document.getElementById('refresh-data');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Actualisation...';
    btn.disabled = true;
    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }, 1000);
});

// Form submissions
document.getElementById('visites-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    console.log('Visite enregistrée:', data);

    // Show success message
    showNotification('Visite enregistrée avec succès!', 'success');
    e.target.reset();
});

document.getElementById('ventes-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    console.log('Vente enregistrée:', data);

    // Show success message
    showNotification('Vente enregistrée avec succès!', 'success');
    e.target.reset();
});

document.getElementById('activites-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData);
    console.log('Activité enregistrée:', data);

    // Show success message
    showNotification('Activité enregistrée avec succès!', 'success');
    e.target.reset();
});

// Notification system
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelector('.notification');
    if (existing) existing.remove();

    // Create notification
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;

    // Add to page
    document.body.appendChild(notification);

    // Show with animation
    setTimeout(() => notification.classList.add('show'), 10);

    // Hide after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Handle window resize for map
window.addEventListener('resize', () => {
    if (document.getElementById('carte-view').classList.contains('active')) {
        if (map) map.invalidateSize();
    }
});