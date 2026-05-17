// Enhanced notification system
function showNotification(message, type = 'info', duration = 5000) {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.75rem;">
            <i class="fas ${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        </div>
    `;

    document.body.appendChild(notification);

    // Trigger animation
    setTimeout(() => notification.classList.add('show'), 100);

    // Auto remove
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    return icons[type] || icons.info;
}

// Global state
let isLoggedIn = false;
let map = null;
let markers = null;
let allData = [];
let filteredData = [];
let ventesEntries = [];
let visitesEntries = [];
let activitesEntries = [];

// Loading overlay functions
function showLoading(message = 'Chargement en cours...') {
    let overlay = document.querySelector('.loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="loading-content">
                <div class="loading-spinner"></div>
                <h3>Chargement</h3>
                <p>${message}</p>
            </div>
        `;
        document.body.appendChild(overlay);
    }
    overlay.classList.add('active');
}

function hideLoading() {
    const overlay = document.querySelector('.loading-overlay');
    if (overlay) {
        overlay.classList.remove('active');
        setTimeout(() => overlay.remove(), 300);
    }
}

// Enhanced form validation
function validateForm(form) {
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;

    inputs.forEach(input => {
        const formGroup = input.closest('.form-group');
        if (formGroup) {
            formGroup.classList.remove('error', 'success');
        }

        if (!input.value.trim()) {
            isValid = false;
            if (formGroup) {
                formGroup.classList.add('error');
                let errorMsg = formGroup.querySelector('.form-error');
                if (!errorMsg) {
                    errorMsg = document.createElement('span');
                    errorMsg.className = 'form-error';
                    formGroup.appendChild(errorMsg);
                }
                errorMsg.textContent = 'Ce champ est obligatoire';
            }
        } else {
            if (formGroup) {
                formGroup.classList.add('success');
                const errorMsg = formGroup.querySelector('.form-error');
                if (errorMsg) errorMsg.remove();
            }
        }
    });

    return isValid;
}

// Button loading state
function setButtonLoading(button, loading = true) {
    if (loading) {
        button.classList.add('btn-loading');
        button.disabled = true;
        button.dataset.originalText = button.innerHTML;
    } else {
        button.classList.remove('btn-loading');
        button.disabled = false;
        if (button.dataset.originalText) {
            button.innerHTML = button.dataset.originalText;
        }
    }
}

// Enhanced tooltips
function initTooltips() {
    const tooltipElements = document.querySelectorAll('[data-tooltip]');
    tooltipElements.forEach(element => {
        element.classList.add('tooltip');
        const tooltipText = element.dataset.tooltip;
        const tooltipDiv = document.createElement('span');
        tooltipDiv.className = 'tooltip-text';
        tooltipDiv.textContent = tooltipText;
        element.appendChild(tooltipDiv);
    });
}

// Smooth scrolling
function smoothScrollTo(element, offset = 0) {
    const elementPosition = element.getBoundingClientRect().top;
    const offsetPosition = elementPosition + window.pageYOffset - offset;

    window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
    });
}

// Enhanced search with debouncing
let searchTimeout;
function handleGlobalSearch(event) {
    clearTimeout(searchTimeout);
    const query = event.target.value;
    searchTimeout = setTimeout(() => {
        applyGlobalSearch(query);
    }, 300);
}

// Enhanced data loading with loading states
async function loadDataWithLoading() {
    showLoading('Chargement des données...');
    try {
        await loadData();
        showNotification('Données chargées avec succès', 'success');
    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Erreur lors du chargement des données', 'error');
    } finally {
        hideLoading();
    }
}

// Enhanced form submission with validation
async function submitFormWithValidation(form, submitFunction) {
    if (!validateForm(form)) {
        showNotification('Veuillez corriger les erreurs dans le formulaire', 'error');
        return false;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
        setButtonLoading(submitBtn, true);
    }

    try {
        const result = await submitFunction();
        showNotification('Données enregistrées avec succès', 'success');
        return result;
    } catch (error) {
        console.error('Form submission error:', error);
        showNotification('Erreur lors de l\'enregistrement', 'error');
        return false;
    } finally {
        if (submitBtn) {
            setButtonLoading(submitBtn, false);
        }
    }
}

// Enhanced modal system
function showModal(title, content, actions = []) {
    // Remove existing modal
    const existingModal = document.querySelector('.modal-overlay');
    if (existingModal) existingModal.remove();

    const modal = document.createElement('div');
    modal.className = 'modal-overlay active';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h2>${title}</h2>
                <button class="modal-close">&times;</button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
            ${actions.length > 0 ? `
                <div class="modal-footer">
                    ${actions.map(action => `
                        <button class="btn ${action.class || 'btn-secondary'}" data-action="${action.action}">
                            ${action.label}
                        </button>
                    `).join('')}
                </div>
            ` : ''}
        </div>
    `;

    document.body.appendChild(modal);

    // Event listeners
    const closeBtn = modal.querySelector('.modal-close');
    closeBtn.addEventListener('click', () => hideModal());

    modal.addEventListener('click', (e) => {
        if (e.target === modal) hideModal();
    });

    // Action buttons
    actions.forEach(action => {
        const btn = modal.querySelector(`[data-action="${action.action}"]`);
        if (btn) {
            btn.addEventListener('click', () => {
                if (action.callback) action.callback();
                hideModal();
            });
        }
    });

    return modal;
}

function hideModal() {
    const modal = document.querySelector('.modal-overlay');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => modal.remove(), 300);
    }
}

// Enhanced keyboard shortcuts
function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + K for search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            const searchInput = document.getElementById('global-search');
            if (searchInput) {
                searchInput.focus();
                searchInput.select();
            }
        }

        // Escape to close modals
        if (e.key === 'Escape') {
            hideModal();
        }

        // Ctrl/Cmd + Enter to submit forms
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            const activeForm = document.activeElement.closest('form');
            if (activeForm) {
                const submitBtn = activeForm.querySelector('button[type="submit"]');
                if (submitBtn) submitBtn.click();
            }
        }
    });
}

// Enhanced animations
function animateElement(element, animation, duration = 300) {
    element.style.animation = `${animation} ${duration}ms ease-in-out`;
    setTimeout(() => {
        element.style.animation = '';
    }, duration);
}

// Success animation for elements
function showSuccessAnimation(element) {
    element.classList.add('success-check');
    setTimeout(() => {
        element.classList.remove('success-check');
    }, 600);
}

// Error animation for elements
function showErrorAnimation(element) {
    element.classList.add('error-shake');
    setTimeout(() => {
        element.classList.remove('error-shake');
    }, 500);
}

// Enhanced data export with progress
async function exportDataWithProgress(format) {
    showLoading('Préparation de l\'export...');

    try {
        const response = await fetch(`/api/export/${format}`);
        if (!response.ok) throw new Error('Export failed');

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `export_${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        showNotification(`Export ${format.toUpperCase()} terminé avec succès`, 'success');
    } catch (error) {
        console.error('Export error:', error);
        showNotification('Erreur lors de l\'export', 'error');
    } finally {
        hideLoading();
    }
}

// Enhanced filter system
function initFilters() {
    const filterContainer = document.querySelector('.filter-badges');
    if (!filterContainer) return;

    // Add filter badges for active filters
    function updateFilterBadges() {
        const activeFilters = getActiveFilters();
        filterContainer.innerHTML = '';

        Object.entries(activeFilters).forEach(([key, value]) => {
            if (value) {
                const badge = document.createElement('span');
                badge.className = 'filter-badge';
                badge.innerHTML = `
                    <span>${key}: ${value}</span>
                    <span class="remove-filter" data-filter="${key}">&times;</span>
                `;
                filterContainer.appendChild(badge);
            }
        });

        // Add event listeners to remove buttons
        filterContainer.querySelectorAll('.remove-filter').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const filterKey = e.target.dataset.filter;
                removeFilter(filterKey);
            });
        });
    }

    function getActiveFilters() {
        // Implement based on your filter system
        return {};
    }

    function removeFilter(key) {
        // Implement filter removal logic
        updateFilterBadges();
        applyFilters();
    }

    // Initial update
    updateFilterBadges();
}

// Enhanced chart interactions
function initChartInteractions() {
    // Add hover effects and tooltips to charts
    const chartContainers = document.querySelectorAll('.chart-container');
    chartContainers.forEach(container => {
        container.addEventListener('mousemove', (e) => {
            const tooltip = container.querySelector('.chart-tooltip');
            if (tooltip) {
                tooltip.style.left = e.offsetX + 10 + 'px';
                tooltip.style.top = e.offsetY - 10 + 'px';
            }
        });
    });
}

// Initialize enhanced features on page load
document.addEventListener('DOMContentLoaded', () => {
    initTooltips();
    initKeyboardShortcuts();
    initFilters();
    initChartInteractions();

    // Enhanced refresh button
    const refreshBtn = document.getElementById('refresh-data');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', loadDataWithLoading);
    }

    // Enhanced form submissions (delegated to support React-inserted forms)
    document.body.addEventListener('submit', async (e) => {
        const form = e.target.closest('form');
        if (!form || !form.id || !form.id.endsWith('-form')) return;
        e.preventDefault();
        const formType = form.id.replace('-form', '');
        const submitFunction = getSubmitFunction(formType);
        if (submitFunction) {
            await submitFormWithValidation(form, submitFunction);
        }
    });
});

function getSubmitFunction(formType) {
    const functions = {
        visites: submitVisite,
        ventes: submitVente,
        activites: submitActivite
    };
    return functions[formType] || null;
}

// Stub functions for form submissions
async function submitVisite() {
    const quartier = document.getElementById('visite-quartier')?.value.trim();
    const date = document.getElementById('visite-date')?.value;
    const statut = document.getElementById('visite-statut')?.value;

    if (!quartier || !date || !statut) {
        throw new Error('Tous les champs de visite sont requis');
    }

    const response = await fetch('/api/visites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quartier, date, statut })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || 'Erreur lors de l\'enregistrement de la visite');
    }

    const result = await response.json();
    await loadData();
    return result;
}

async function submitVente() {
    const quartier = document.getElementById('vente-quartier')?.value.trim();
    const cartes = Number(document.getElementById('vente-cartes')?.value || 0);
    const montant = Number(document.getElementById('vente-montant')?.value || 0);

    if (!quartier || cartes <= 0 || montant <= 0) {
        throw new Error('Tous les champs de vente sont requis');
    }

    const response = await fetch('/api/ventes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quartier, cartes, montant })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || 'Erreur lors de l\'enregistrement de la vente');
    }

    const result = await response.json();
    await loadData();
    return result;
}

async function submitActivite() {
    const type = document.getElementById('activite-type')?.value.trim();
    const quartier = document.getElementById('activite-quartier')?.value.trim();
    const participants = Number(document.getElementById('activite-participants')?.value || 0);

    if (!type || !quartier || participants <= 0) {
        throw new Error('Tous les champs d\'activité sont requis');
    }

    const response = await fetch('/api/activites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, quartier, participants })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.detail || 'Erreur lors de l\'enregistrement de l\'activité');
    }

    const result = await response.json();
    await loadData();
    return result;
}

window.enableLegacyDataAccess = async function () {
    isLoggedIn = true;
    if (window.loadData) {
        await loadData();
    }
};

// Enhanced error handling
window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
    showNotification('Une erreur inattendue s\'est produite', 'error');
});

window.addEventListener('error', (event) => {
    console.error('JavaScript error:', event.error);
    showNotification('Une erreur JavaScript s\'est produite', 'error');
});

// Floating Action Button functionality
function initFAB() {
    const fab = document.getElementById('fab-main');
    if (!fab) return;

    // Show FAB when logged in
    if (isLoggedIn) {
        fab.style.display = 'flex';
    }

    fab.addEventListener('click', () => {
        showModal('Actions Rapides', `
            <div style="display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
                <button class="btn-primary" onclick="showView('ventes'); document.getElementById('vente-quartier').focus(); hideModal();">
                    <i class="fas fa-shopping-cart"></i>
                    Nouvelle Vente
                </button>
                <button class="btn-primary" onclick="showView('visites'); document.getElementById('visite-quartier').focus(); hideModal();">
                    <i class="fas fa-calendar-plus"></i>
                    Nouvelle Visite
                </button>
                <button class="btn-primary" onclick="showView('activites'); document.getElementById('activite-type').focus(); hideModal();">
                    <i class="fas fa-users"></i>
                    Nouvelle Activité
                </button>
                <button class="btn-secondary" onclick="loadDataWithLoading(); hideModal();">
                    <i class="fas fa-sync-alt"></i>
                    Actualiser Données
                </button>
            </div>
        `);
    });
}

// Apply theme preference
function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.body.classList.toggle('dark-mode', isDark);
    const icon = document.querySelector('#theme-toggle i');
    if (icon) {
        icon.className = isDark ? 'fas fa-sun' : 'fas fa-moon';
    }
    localStorage.setItem('pastef_theme', theme);
}

function initThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', () => {
        const currentTheme = document.body.classList.contains('dark-mode') ? 'dark' : 'light';
        applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
    });
}

function loadThemePreference() {
    const savedTheme = localStorage.getItem('pastef_theme');
    applyTheme(savedTheme === 'dark' ? 'dark' : 'light');
}

// Check login status on page load
window.addEventListener('load', () => {
    loadThemePreference();
    initThemeToggle();

    if (document.getElementById('login-form')) {
        checkLoginStatus();
    } else {
        isLoggedIn = true;
        if (window.loadData) {
            loadData();
        }
    }
});

// Check if user is logged in
function getViewFromPath(pathname) {
    const path = pathname.replace(/^\/+|\/+$/g, '');
    if (['dashboard', 'visites', 'ventes', 'activites', 'app'].includes(path)) {
        return path === 'app' ? 'carte' : path;
    }
    return 'carte';
}

function checkLoginStatus() {
    const user = localStorage.getItem('pastef_user');
    if (user) {
        isLoggedIn = true;
        showDashboard();
        const initialView = getViewFromPath(window.location.pathname);
        showView(initialView, false);
        history.replaceState({ viewId: initialView }, '', initialView === 'carte' ? '/app' : `/${initialView}`);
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
const loginForm = document.getElementById('login-form');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();

        if (!username || !password) {
            showNotification('Veuillez saisir vos identifiants', 'error');
            return;
        }

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (!response.ok) {
                throw new Error('Identifiants invalides');
            }

            const result = await response.json();
            localStorage.setItem('pastef_user', JSON.stringify({ username: result.username, loginTime: Date.now() }));
            isLoggedIn = true;
            showDashboard();
            const loginView = getViewFromPath(window.location.pathname);
            showView(loginView);
            await loadData();
            showNotification('Connexion réussie !', 'success');
        } catch (error) {
            console.error('Login error:', error);
            showNotification('Identifiants invalides', 'error');
        }
    });
}

// Logout handler
const logoutButton = document.getElementById('logout-btn');
logoutButton?.addEventListener('click', () => {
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

// Navigation
function showView(viewId, updateHistory = true) {
    // Hide all views
    document.querySelectorAll('.view').forEach(view => view.classList.remove('active'));
    // Remove active class from nav items
    document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));

    // Show selected view
    const targetView = document.getElementById(viewId + '-view');
    if (!targetView) return;
    targetView.classList.add('active');

    // Add active class to corresponding nav item
    document.querySelector(`[data-view="${viewId}"]`)?.classList.add('active');

    // Update page title
    const titles = {
        carte: 'Carte Interactive',
        dashboard: 'Dashboard',
        visites: 'Gestion des Visites',
        ventes: 'Gestion des Ventes',
        activites: 'Gestion des Activités'
    };
    document.querySelector('.page-title').textContent = titles[viewId] || 'Dashboard SIG';

    // Update browser URL for SPA navigation
    if (updateHistory) {
        const path = viewId === 'carte' ? '/app' : `/${viewId}`;
        history.pushState({ viewId }, '', path);
    }

    // Show search only on map view
    const searchBar = document.getElementById('search-bar');
    if (searchBar) {
        searchBar.style.display = viewId === 'carte' ? 'flex' : 'none';
    }

    // Initialize map if switching to map view
    if (viewId === 'carte') {
        setTimeout(() => {
            initMap();
            if (map) map.invalidateSize();
        }, 100);
    }
}

window.addEventListener('popstate', event => {
    const viewId = (event.state && event.state.viewId) || getViewFromPath(window.location.pathname);
    showView(viewId, false);
});

async function loadDatabaseData() {
    ventesEntries = [];
    visitesEntries = [];
    activitesEntries = [];

    try {
        const ventesRes = await fetch('/api/ventes?limit=10');
        if (ventesRes.ok) {
            const ventesData = await ventesRes.json();
            const ventes = Array.isArray(ventesData) ? ventesData : ventesData.ventes || [];
            ventesEntries = ventes.slice(0, 6).map(v => ({
                id: v.id,
                quartier: v.quartier,
                nom: v.nom,
                prenom: v.prenom,
                telephone: v.telephone,
                cartes: v.cartes,
                montant: v.montant
            }));
        } else {
            console.warn('Failed to load ventes:', ventesRes.status, ventesRes.statusText);
        }
    } catch (error) {
        console.error('Error loading ventes data:', error);
    }

    try {
        const visitesRes = await fetch('/api/visites?limit=10');
        if (visitesRes.ok) {
            const visitesData = await visitesRes.json();
            const visites = Array.isArray(visitesData) ? visitesData : visitesData.visites || [];
            visitesEntries = visites.slice(0, 6).map(v => ({
                id: v.id,
                quartier: v.quartier,
                date: v.date_visite,
                statut: v.statut === 'realisee' ? 'Réalisée' : v.statut === 'annulee' ? 'Annulée' : 'Planifiée',
                notes: v.notes
            }));
        } else {
            console.warn('Failed to load visites:', visitesRes.status, visitesRes.statusText);
        }
    } catch (error) {
        console.error('Error loading visites data:', error);
    }

    try {
        const activitesRes = await fetch('/api/activites?limit=10');
        if (activitesRes.ok) {
            const activitesData = await activitesRes.json();
            const activites = Array.isArray(activitesData) ? activitesData : activitesData.activites || [];
            activitesEntries = activites.slice(0, 6).map(a => ({
                id: a.id,
                quartier: a.quartier,
                type: a.type_activite === 'porte_a_porte' ? 'Porte à porte' : a.type_activite === 'distribution' ? 'Distribution' : 'Meeting',
                participants: a.participants,
                notes: a.notes
            }));
        } else {
            console.warn('Failed to load activites:', activitesRes.status, activitesRes.statusText);
        }
    } catch (error) {
        console.error('Error loading activites data:', error);
    }
}

// Enhanced error handling
function handleApiError(error, context) {
    console.error(`Error in ${context}:`, error);
    let message = 'Une erreur inattendue s\'est produite';

    if (error.response) {
        message = error.response.data?.detail || `Erreur ${error.response.status}`;
    } else if (error.message) {
        message = error.message;
    }

    showNotification(message, 'error');
}

// Loading states management
function setLoadingState(elementId, loading) {
    const element = document.getElementById(elementId);
    if (!element) return;

    if (loading) {
        element.classList.add('loading');
        element.disabled = true;
    } else {
        element.classList.remove('loading');
        element.disabled = false;
    }
}

// Enhanced data loading with retry mechanism
async function loadDataWithRetry(maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            await loadData();
            return;
        } catch (error) {
            console.warn(`Data loading attempt ${attempt} failed:`, error);
            if (attempt === maxRetries) {
                handleApiError(error, 'data loading');
                showNotification('Impossible de charger les données après plusieurs tentatives', 'error');
            } else {
                await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            }
        }
    }
}

// Fetch data with enhanced error handling
async function loadData() {
    if (!isLoggedIn) return;

    setLoadingState('refresh-data', true);

    try {
        const response = await fetch('/api/data');
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const result = await response.json();
        allData = Array.isArray(result) ? result : result.data || [];
        filteredData = [...allData];

        console.log('Data loaded:', allData.length, 'records');

        // Update UI components
        displayMarkers(filteredData);
        updateStats(filteredData);
        await loadDatabaseData();
        updateDashboardWidgets(filteredData);
        renderQuartierCards(filteredData);
        renderDashboardLists(filteredData);
        renderCarteViewLists(filteredData);
        renderVentesEntries();
        renderVisitesEntries();
        renderActivitesEntries();
        renderRecentActivities();
        populateSelects();

        showNotification('Données mises à jour avec succès', 'success');
    } catch (error) {
        handleApiError(error, 'data loading');
    } finally {
        setLoadingState('refresh-data', false);
    }
}

// Display markers
function displayMarkers(data) {
    if (!markers) return;

    markers.clearLayers();

    data.forEach(item => {
        const lat = parseFloat(item.latitude);
        const lng = parseFloat(item.longitude);
        const quartierLabel = item.quartier ? item.quartier : 'Quartier inconnu';
        const typeLabel = item.urbain_rural ? item.urbain_rural : 'Non renseigné';

        if (!isNaN(lat) && !isNaN(lng)) {
            const marker = L.marker([lat, lng]);
            marker.bindPopup(`
                <div style="font-family: Inter, sans-serif; max-width: 220px;">
                    <h3 style="margin: 0 0 8px 0; color: #007A33; font-size: 16px;">${quartierLabel}</h3>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Population :</strong> ${item.population.toLocaleString()}</p>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Type :</strong> ${typeLabel}</p>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Cartes vendues :</strong> ${item.cartes_vendues.toLocaleString()}</p>
                    <p style="margin: 4px 0; font-size: 14px;"><strong>Montant :</strong> ${item.montant.toLocaleString()} FCFA</p>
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
    setStatValue('pop-total-value', popTotal.toLocaleString());

    // Nombre de quartiers
    const quartiersTotal = new Set(data.map(item => item.quartier ? item.quartier : 'Quartier inconnu')).size;
    setStatValue('quartiers-total-value', quartiersTotal);

    // Cartes vendues
    const cartesVendues = data.reduce((sum, item) => sum + item.cartes_vendues, 0);
    setStatValue('cartes-vendues-value', cartesVendues.toLocaleString());

    // Montant total
    const montantTotal = data.reduce((sum, item) => sum + item.montant, 0);
    setStatValue('montant-total-value', montantTotal.toLocaleString());

    // Update sidebar stats
    setStatValue('sidebar-pop', popTotal.toLocaleString());
    setStatValue('sidebar-quartiers', quartiersTotal);
    setStatValue('sidebar-ventes', cartesVendues.toLocaleString());

    // Couverture (simplifiée)
    const visites = data.filter(item => item.visite).length;
    const couverture = quartiersTotal > 0 ? Math.round((visites / quartiersTotal) * 100) : 0;
    setStatValue('sidebar-couverture', `${couverture}%`);
}

function setStatValue(elementId, value) {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = value;
    el.classList.add('pulse');
    setTimeout(() => el.classList.remove('pulse'), 1000);
}

function renderQuartierCards(data) {
    const container = document.getElementById('quartier-cards');
    if (!container) return;

    const topQuartiers = [...data]
        .sort((a, b) => b.population - a.population)
        .slice(0, 4);

    container.innerHTML = topQuartiers.map(item => {
        const quartierLabel = item.quartier ? item.quartier : 'Quartier inconnu';
        const typeLabel = item.urbain_rural ? item.urbain_rural : 'Non renseigné';
        return `
            <article class="quartier-card">
                <h3>${quartierLabel}</h3>
                <p class="quartier-meta">${typeLabel}</p>
                <div class="quartier-metrics">
                    <span><strong>${item.population.toLocaleString()}</strong> hab.</span>
                    <span><strong>${item.cartes_vendues.toLocaleString()}</strong> cartes</span>
                </div>
            </article>
        `;
    }).join('');
}

function renderDashboardLists(data) {
    const topPop = [...data]
        .sort((a, b) => b.population - a.population)
        .slice(0, 5);
    const topVentes = [...data]
        .sort((a, b) => b.montant - a.montant)
        .slice(0, 5);

    const popContainer = document.getElementById('top-quartiers-pop');
    const ventesContainer = document.getElementById('top-quartiers-ventes');

    if (popContainer) {
        popContainer.innerHTML = topPop.map((item, index) => {
            const quartierLabel = item.quartier ? item.quartier : 'Quartier inconnu';
            return `
                <div class="top-list-item">
                    <span>${index + 1}. ${quartierLabel}</span>
                    <strong>${item.population.toLocaleString()} hab.</strong>
                </div>
            `;
        }).join('');
    }

    if (ventesContainer) {
        ventesContainer.innerHTML = topVentes.map((item, index) => {
            const quartierLabel = item.quartier ? item.quartier : 'Quartier inconnu';
            return `
                <div class="top-list-item">
                    <span>${index + 1}. ${quartierLabel}</span>
                    <strong>${item.montant.toLocaleString()} FCFA</strong>
                </div>
            `;
        }).join('');
    }
}

function renderCarteViewLists(data) {
    // Quartiers en vedette (Top 5 by population)
    const quartiersVedette = document.getElementById('quartiers-vedette');
    if (quartiersVedette) {
        const topQuartiers = [...data]
            .sort((a, b) => b.population - a.population)
            .slice(0, 5);
        
        quartiersVedette.innerHTML = topQuartiers.map(item => {
            const quartierLabel = item.quartier ? item.quartier : 'Quartier inconnu';
            return `
                <div class="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div class="flex items-center gap-2">
                        <i class="fas fa-map-pin text-emerald-600"></i>
                        <span class="font-medium text-slate-900">${quartierLabel}</span>
                    </div>
                    <span class="text-emerald-600 font-semibold">${item.population.toLocaleString()}</span>
                </div>
            `;
        }).join('');
    }

    // Activités récentes
    const activitesRecentes = document.getElementById('activites-recentes');
    if (activitesRecentes) {
        const recentActivites = activitesEntries.slice(0, 4);
        
        activitesRecentes.innerHTML = recentActivites.map(a => {
            const icons = { 'Porte à porte': 'fa-person-walking', 'Distribution': 'fa-box', 'Meeting': 'fa-users', 'Formation': 'fa-chalkboard' };
            const icon = icons[a.type] || 'fa-circle';
            return `
                <div class="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div class="flex items-center gap-2">
                        <i class="fas ${icon} text-purple-600"></i>
                        <div>
                            <p class="font-medium text-slate-900">${a.type || 'Activité'}</p>
                            <p class="text-xs text-slate-500">${a.quartier || 'Quartier'}</p>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

async function updateDashboardWidgets(data) {
    let stats = {
        ventes: { cartes_total: 0 },
        visites: 0,
        activites: { count: 0 }
    };

    try {
        const response = await fetch('/api/stats');
        if (!response.ok) {
            console.warn('Failed to load stats:', response.status, response.statusText);
            throw new Error('Stats API error');
        }
        stats = await response.json();
    } catch (error) {
        console.error('Error loading stats:', error);
    }

    const ventesCount = stats.ventes?.cartes_total ?? data.reduce((sum, item) => sum + item.cartes_vendues, 0);
    const visitesCount = stats.visites ?? data.filter(item => item.visite).length;
    const activitesCount = stats.activites?.count ?? activitesEntries.length;

    safeSetText('dashboard-ventes-count', Number(ventesCount).toLocaleString());
    safeSetText('dashboard-visites-count', Number(visitesCount).toLocaleString());
    safeSetText('dashboard-activites-count', Number(activitesCount).toLocaleString());

    const quartiersActifs = new Set(data.map(item => item.quartier ? item.quartier : 'Quartier inconnu')).size;
    const couverture = quartiersActifs > 0 ? Math.round((visitesCount / quartiersActifs) * 100) : 0;
    const dashboardCouvertureEl = document.getElementById('dashboard-couverture-count');
    if (dashboardCouvertureEl) {
        dashboardCouvertureEl.textContent = `${couverture}%`;
    }

    updateMiniCharts({ ventes: { cartes_total: ventesCount }, visites: visitesCount, activites: { count: activitesCount } }, couverture);
}

function safeSetText(id, text) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = text;
    }
}

function updateMiniCharts(stats, couverture) {
    // Ventes chart
    const ventesCtx = document.getElementById('ventes-chart');
    if (ventesCtx) {
        new Chart(ventesCtx, {
            type: 'line',
            data: {
                labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'],
                datasets: [{
                    data: [65, 78, 90, 81, 95, stats.ventes.cartes_total],
                    borderColor: '#007A33',
                    backgroundColor: 'rgba(0, 122, 51, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { display: false },
                    y: { display: false }
                },
                elements: {
                    point: { radius: 0 }
                }
            }
        });
    }

    // Visites chart
    const visitesCtx = document.getElementById('visites-chart');
    if (visitesCtx) {
        new Chart(visitesCtx, {
            type: 'bar',
            data: {
                labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'],
                datasets: [{
                    data: [12, 19, 15, 25, 22, stats.visites],
                    backgroundColor: '#C1121F',
                    borderRadius: 2
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { display: false },
                    y: { display: false }
                }
            }
        });
    }

    // Activites chart
    const activitesCtx = document.getElementById('activites-chart');
    if (activitesCtx) {
        new Chart(activitesCtx, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [stats.activites.count, 10 - stats.activites.count],
                    backgroundColor: ['#007A33', '#e5e7eb'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                cutout: '70%'
            }
        });
    }

    // Couverture chart
    const couvertureCtx = document.getElementById('couverture-chart');
    if (couvertureCtx) {
        new Chart(couvertureCtx, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [couverture, 100 - couverture],
                    backgroundColor: ['#f59e0b', '#e5e7eb'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                cutout: '70%'
            }
        });
    }
}

function renderVentesEntries() {
    const container = document.getElementById('recent-ventes');
    if (!container) return;

    if (ventesEntries.length === 0) {
        container.innerHTML = '<div class="empty-card">Aucune vente enregistrée</div>';
        return;
    }

    container.innerHTML = ventesEntries.map(entry => {
        return `
            <div class="activity-item">
                <div class="activity-header">
                    <strong>${entry.prenom} ${entry.nom}</strong>
                    <span class="badge">${entry.quartier}</span>
                </div>
                <div class="activity-details">
                    <span><i class="fas fa-phone"></i> ${entry.telephone}</span>
                    <span><i class="fas fa-shopping-cart"></i> ${entry.cartes.toLocaleString()} cartes</span>
                </div>
                <div class="activity-details">
                    <span><strong>${entry.montant.toLocaleString()} FCFA</strong></span>
                </div>
            </div>
        `;
    }).join('');
}

function renderVisitesEntries() {
    const container = document.getElementById('recent-visites');
    if (!container) return;

    if (visitesEntries.length === 0) {
        container.innerHTML = '<div class="empty-card">Aucune visite enregistrée</div>';
        return;
    }

    container.innerHTML = visitesEntries.map(entry => {
        return `
            <div class="activity-item">
                <div class="activity-header">
                    <strong>${entry.quartier}</strong>
                    <span class="badge">${entry.statut}</span>
                </div>
                <div class="activity-details">
                    <span><i class="fas fa-calendar-day"></i> ${entry.date}</span>
                </div>
                ${entry.notes ? `<div class="activity-details">${entry.notes}</div>` : ''}
            </div>
        `;
    }).join('');
}

function renderActivitesEntries() {
    const container = document.getElementById('recent-activites');
    if (!container) return;

    if (activitesEntries.length === 0) {
        container.innerHTML = '<div class="empty-card">Aucune activité enregistrée</div>';
        return;
    }

    container.innerHTML = activitesEntries.map(entry => {
        return `
            <div class="activity-item">
                <div class="activity-header">
                    <strong>${entry.quartier}</strong>
                    <span class="badge">${entry.type}</span>
                </div>
                <div class="activity-details">
                    <span><i class="fas fa-users"></i> ${entry.participants.toLocaleString()} participants</span>
                </div>
                ${entry.notes ? `<div class="activity-details">${entry.notes}</div>` : ''}
            </div>
        `;
    }).join('');
}

function renderVentesListForm() {
    const container = document.getElementById('ventes-list');
    if (!container) return;

    if (ventesEntries.length === 0) {
        container.innerHTML = '<div class="empty-card">Aucune vente enregistrée</div>';
        return;
    }

    container.innerHTML = ventesEntries.map(entry => {
        return `
            <div class="activity-item">
                <div class="activity-header">
                    <strong>${entry.prenom} ${entry.nom}</strong>
                    <span class="badge">${entry.quartier}</span>
                </div>
                <div class="activity-details">
                    <span><i class="fas fa-phone"></i> ${entry.telephone}</span>
                    <span><i class="fas fa-shopping-cart"></i> ${entry.cartes.toLocaleString()} cartes</span>
                </div>
                <div class="activity-details">
                    <span><strong>${entry.montant.toLocaleString()} FCFA</strong></span>
                </div>
            </div>
        `;
    }).join('');
}

function renderVisitesListForm() {
    const container = document.getElementById('visites-list');
    if (!container) return;

    if (visitesEntries.length === 0) {
        container.innerHTML = '<div class="empty-card">Aucune visite enregistrée</div>';
        return;
    }

    container.innerHTML = visitesEntries.map(entry => {
        return `
            <div class="activity-item">
                <div class="activity-header">
                    <strong>${entry.quartier}</strong>
                    <span class="badge">${entry.statut}</span>
                </div>
                <div class="activity-details">
                    <span><i class="fas fa-calendar-day"></i> ${entry.date}</span>
                </div>
                ${entry.notes ? `<div class="activity-details">${entry.notes}</div>` : ''}
            </div>
        `;
    }).join('');
}

function renderActivitesListForm() {
    const container = document.getElementById('activites-list');
    if (!container) return;

    if (activitesEntries.length === 0) {
        container.innerHTML = '<div class="empty-card">Aucune activité enregistrée</div>';
        return;
    }

    container.innerHTML = activitesEntries.map(entry => {
        return `
            <div class="activity-item">
                <div class="activity-header">
                    <strong>${entry.quartier}</strong>
                    <span class="badge">${entry.type}</span>
                </div>
                <div class="activity-details">
                    <span><i class="fas fa-users"></i> ${entry.participants.toLocaleString()} participants</span>
                </div>
                ${entry.notes ? `<div class="activity-details">${entry.notes}</div>` : ''}
            </div>
        `;
    }).join('');
}

function renderRecentActivities() {
    const container = document.getElementById('recent-activities');
    if (!container) return;

    const activities = [
        ...ventesEntries.map(entry => ({
            type: 'Vente',
            title: `${entry.prenom} ${entry.nom}`,
            quartier: entry.quartier,
            date: entry.date || new Date().toLocaleDateString('fr-FR'),
            detail: `${entry.cartes.toLocaleString()} cartes vendues`,
            icon: 'fa-shopping-cart'
        })),
        ...visitesEntries.map(entry => ({
            type: 'Visite',
            title: entry.quartier,
            quartier: entry.quartier,
            date: entry.date || new Date().toLocaleDateString('fr-FR'),
            detail: entry.statut,
            icon: 'fa-calendar-check'
        })),
        ...activitesEntries.map(entry => ({
            type: 'Activité',
            title: entry.quartier,
            quartier: entry.quartier,
            date: entry.date || new Date().toLocaleDateString('fr-FR'),
            detail: `${entry.participants.toLocaleString()} participants`,
            icon: 'fa-users'
        }))
    ];

    if (activities.length === 0) {
        container.innerHTML = '<div class="empty-card">Aucune activité récente</div>';
        return;
    }

    const sorted = activities.sort((a, b) => {
        const dateA = new Date(a.date.split('/').reverse().join('-'));
        const dateB = new Date(b.date.split('/').reverse().join('-'));
        return dateB - dateA;
    }).slice(0, 8);

    container.innerHTML = sorted.map(item => {
        return `
            <article class="timeline-item">
                <span class="timeline-icon"><i class="fas ${item.icon}"></i></span>
                <div class="timeline-content">
                    <span class="timeline-type">${item.type}</span>
                    <h4>${item.title}</h4>
                    <p>${item.detail}</p>
                    <span class="timeline-meta">${item.quartier} · ${item.date}</span>
                </div>
            </article>
        `;
    }).join('');
}

// Populate select elements
function populateSelects() {
    const quartiers = [...new Set(allData.map(item => item.quartier).filter(Boolean))].sort();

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

    if (currentSearch) {
        applyGlobalSearch(currentSearch);
        return;
    }

    displayMarkers(filteredData);
    updateStats(filteredData);
    updateDashboardWidgets(filteredData);
    renderQuartierCards(filteredData);
    renderDashboardLists(filteredData);
    if (map) map.invalidateSize();
}

// Search logic
function applyGlobalSearch(query) {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
        filteredData = [...allData];
    } else {
        filteredData = allData.filter(item => {
            return item.quartier?.toLowerCase().includes(normalized) ||
                String(item.urbain_rural || '').toLowerCase().includes(normalized);
        });
    }

    displayMarkers(filteredData);
    updateStats(filteredData);
    updateDashboardWidgets(filteredData);
    renderQuartierCards(filteredData);
    renderDashboardLists(filteredData);
    if (map) map.invalidateSize();
}

function handleGlobalSearch(event) {
    clearTimeout(searchTimeout);
    currentSearch = event.target.value;
    searchTimeout = setTimeout(() => {
        applyGlobalSearch(currentSearch);
    }, 250);
}

document.getElementById('global-search')?.addEventListener('input', handleGlobalSearch);

// Navigation event listeners
document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', event => {
        event.preventDefault();
        const viewId = btn.getAttribute('data-view');
        if (viewId) {
            showView(viewId);
        }
    });
});

// Filter event listeners
document.getElementById('apply-filters')?.addEventListener('click', applyFilters);

document.getElementById('quick-new-vente')?.addEventListener('click', () => {
    showView('ventes');
    document.getElementById('vente-quartier')?.focus();
});

document.getElementById('quick-new-visite')?.addEventListener('click', () => {
    showView('visites');
    document.getElementById('visite-quartier')?.focus();
});

document.getElementById('quick-new-activite')?.addEventListener('click', () => {
    showView('activites');
    document.getElementById('activite-quartier')?.focus();
});

// Refresh data
document.getElementById('refresh-data')?.addEventListener('click', () => {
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
document.getElementById('visites-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const selectedQuartier = (formData.get('visite-quartier') || '').trim();
    const customQuartier = (formData.get('visite-quartier-custom') || '').trim();
    const quartierValue = selectedQuartier || customQuartier;
    if (!quartierValue) {
        showNotification('Veuillez renseigner un quartier pour la visite', 'error');
        return;
    }
    const payload = {
        quartier: quartierValue,
        date_visite: formData.get('visite-date'),
        statut: formData.get('visite-statut'),
        notes: formData.get('visite-notes') || ''
    };

    try {
        const response = await fetch('/api/visites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Erreur serveur');

        const result = await response.json();
        visitesEntries.unshift({
            id: result.id,
            quartier: payload.quartier,
            date: payload.date_visite,
            statut: payload.statut === 'realisee' ? 'Réalisée' : payload.statut === 'annulee' ? 'Annulée' : 'Planifiée',
            notes: payload.notes
        });
        visitesEntries = visitesEntries.slice(0, 6);
        renderVisitesEntries();
        renderVisitesListForm();
        renderRecentActivities();
        updateDashboardWidgets(filteredData);
        showNotification('Visite enregistrée avec succès!', 'success');
        e.target.reset();
    } catch (error) {
        console.error('Error saving visite:', error);
        showNotification('Erreur lors de l’enregistrement de la visite', 'error');
    }
});

document.getElementById('ventes-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const selectedQuartier = (formData.get('vente-quartier') || '').trim();
    const customQuartier = (formData.get('vente-quartier-custom') || '').trim();
    const quartierValue = selectedQuartier || customQuartier;
    if (!quartierValue) {
        showNotification('Veuillez renseigner un quartier pour la vente', 'error');
        return;
    }
    const data = {
        quartier: quartierValue,
        nom: formData.get('vente-nom'),
        prenom: formData.get('vente-prenom'),
        telephone: formData.get('vente-telephone'),
        cartes: parseInt(formData.get('vente-cartes'), 10),
        montant: parseInt(formData.get('vente-montant'), 10)
    };

    try {
        const response = await fetch('/api/ventes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            const result = await response.json();
            ventesEntries.unshift({
                id: result.id,
                quartier: data.quartier,
                nom: data.nom,
                prenom: data.prenom,
                telephone: data.telephone,
                cartes: data.cartes,
                montant: data.montant,
                date: new Date().toLocaleDateString('fr-FR')
            });
            ventesEntries = ventesEntries.slice(0, 6);
            renderVentesEntries();
            renderVentesListForm();
            renderRecentActivities();
            updateDashboardWidgets(filteredData);
            showNotification('Vente enregistrée avec succès!', 'success');
            e.target.reset();
        } else {
            throw new Error('Erreur lors de l\'enregistrement');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('Erreur lors de l\'enregistrement de la vente', 'error');
    }
});

document.getElementById('activites-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const selectedQuartier = (formData.get('activite-quartier') || '').trim();
    const customQuartier = (formData.get('activite-quartier-custom') || '').trim();
    const quartierValue = selectedQuartier || customQuartier;
    if (!quartierValue) {
        showNotification('Veuillez renseigner un quartier pour l’activité', 'error');
        return;
    }
    const payload = {
        quartier: quartierValue,
        type_activite: formData.get('activite-type'),
        participants: parseInt(formData.get('activite-participants'), 10) || 0,
        notes: formData.get('activite-notes') || ''
    };

    try {
        const response = await fetch('/api/activites', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Erreur serveur');

        const result = await response.json();
        activitesEntries.unshift({
            id: result.id,
            quartier: payload.quartier,
            type: payload.type_activite === 'porte_a_porte' ? 'Porte à porte' : payload.type_activite === 'distribution' ? 'Distribution' : 'Meeting',
            participants: payload.participants,
            notes: payload.notes,
            date: new Date().toLocaleDateString('fr-FR')
        });
        activitesEntries = activitesEntries.slice(0, 6);
        renderActivitesEntries();
        renderActivitesListForm();
        renderRecentActivities();
        updateDashboardWidgets(filteredData);
        showNotification('Activité enregistrée avec succès!', 'success');
        e.target.reset();
    } catch (error) {
        console.error('Error saving activite:', error);
        showNotification('Erreur lors de l’enregistrement de l’activité', 'error');
    }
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

// Export data as CSV
async function exportData(dataType) {
    try {
        setLoadingState('refresh-data', true);
        showNotification('Préparation de l\'export...', 'info');

        const response = await fetch(`/api/export/${dataType}`);
        if (!response.ok) {
            throw new Error(`Erreur HTTP: ${response.status}`);
        }

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `${dataType}_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        showNotification('Export terminé avec succès!', 'success');
    } catch (error) {
        handleApiError(error, `export ${dataType}`);
    } finally {
        setLoadingState('refresh-data', false);
    }
}