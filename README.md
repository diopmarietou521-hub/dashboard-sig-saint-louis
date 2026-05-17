# SIG Saint-Louis - Dashboard PASTEF

Plateforme de gestion territoriale pour Saint-Louis avec dashboard interactif, cartes, ventes, visites et activités.

## � Table des matières

- [Fonctionnalités](#-fonctionnalités)
- [Installation](#installation)
- [Configuration](#configuration)
- [Démarrage](#démarrage)
- [Architecture](#architecture)
- [Endpoints API](#endpoints-api)
- [Dépannage](#dépannage)

## ✨ Fonctionnalités

- **Carte interactive** : Visualisation des quartiers avec Leaflet
- **Dashboard** : Statistiques et métriques en temps réel
- **Gestion des ventes** : Enregistrement des cartes vendues
- **Suivi des visites** : Planification et suivi des visites terrain
- **Activités** : Gestion des événements communautaires
- **Filtres** : Recherche par quartier, population, type
- **Données géospatiales** : Projection UTM vers WGS84

## Installation

### Prérequis

- Python 3.8+
- pip (gestionnaire de paquets Python)
- Données Excel dans `Data/base de données .xlsx`

### 1. Cloner le repository

```bash
cd /path/to/project
```

### 2. Créer l'environnement virtuel

```bash
# Linux/macOS
python3 -m venv .venv
source .venv/bin/activate

# Windows
python -m venv .venv
.venv\Scripts\activate
```

### 3. Installer les dépendances

```bash
pip install -r requirements.txt
```

## Configuration

### Variables d'environnement

1. Copier le fichier d'exemple:
```bash
cp .env.example .env
```

2. Éditer `.env` avec vos valeurs:
```env
APP_NAME=SIG Saint-Louis API
DEBUG=False
DATABASE_URL=postgresql://user:password@localhost/sig_saint_louis
EXCEL_PATH=Data/base de données .xlsx
CACHE_TTL=3600
API_HOST=127.0.0.1
API_PORT=8000
CORS_ORIGINS=*
LOG_LEVEL=INFO
```

### Paramètres importants

| Paramètre | Description | Défaut |
|-----------|-------------|--------|
| `DEBUG` | Mode debug | False |
| `EXCEL_PATH` | Chemin vers le fichier Excel | Data/base de données .xlsx |
| `CACHE_TTL` | Durée du cache en secondes | 3600 |
| `CORS_ORIGINS` | Origines CORS autorisées | * |
| `LOG_LEVEL` | Niveau de logging | INFO |

## Démarrage

### Lancement du serveur

```bash
# Mode development
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Mode production
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### Accès à l'application

- **Page d'accueil** : http://localhost:8000
- **Dashboard** : http://localhost:8000/
- **Santé de l'API** : http://localhost:8000/health
- **Documentation Swagger** : http://localhost:8000/docs
- **Redoc** : http://localhost:8000/redoc

## Architecture

### Structure du projet

```
app/
├── main.py              # Application FastAPI principale
├── config.py            # Configuration et paramètres
├── database.py          # Modèles et configuration DB
├── models/
│   └── data.py         # Modèles Pydantic
├── routes/
│   ├── data.py         # Endpoints pour les données
│   ├── ventes.py       # Endpoints pour les ventes
│   ├── visites.py      # Endpoints pour les visites
│   └── activites.py    # Endpoints pour les activités
├── services/
│   └── data_service.py # Logique métier
└── utils/
    └── projection.py    # Utilitaires géospatiales

Data/
├── Limites_communes.shp    # Données géospatiales
├── base de données .xlsx   # Données principales

static/                 # Fichiers statiques (CSS, JS)
templates/              # Templates Jinja2 (HTML)
```

### Flux de données

```
Excel → Load → Filter → Project → Process → Cache → API Response
```

## Endpoints API

### Données

#### GET `/api/data`
Récupère les données de tous les quartiers.

**Réponse:**
```json
[
  {
    "quartier": "Sor",
    "latitude": 16.034,
    "longitude": -16.245,
    "population": 45000,
    "urbain_rural": "URBAIN",
    "cartes_vendues": 450,
    "montant": 2250000,
    "visite": true,
    "progression": 75
  }
]
```

#### GET `/api/stats`
Récupère les statistiques générales.

**Réponse:**
```json
{
  "population_totale": 250000,
  "quartiers_count": 5,
  "ventes_total": 15000000,
  "visites_count": 4,
  "couverture_pct": 80.0
}
```

### Ventes

#### POST `/api/ventes`
Enregistre une nouvelle vente.

#### GET `/api/ventes`
Récupère l'historique des ventes.

### Visites

#### POST `/api/visites`
Enregistre une nouvelle visite.

#### GET `/api/visites`
Récupère l'historique des visites.

### Activités

#### POST `/api/activites`
Enregistre une nouvelle activité.

#### GET `/api/activites`
Récupère la liste des activités.

## Déploiement

### Préparation pour la production

1. **Modifier les variables d'environnement:**
```env
DEBUG=False
CORS_ORIGINS=https://yourdomain.com
```

2. **Utiliser une base de données production:**
```env
DATABASE_URL=postgresql://user:pass@prod-db:5432/sig_saint_louis
```

3. **Déployer avec un serveur ASGI:**
```bash
gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker
```

## Dépannage

### Erreur: "Fichier Excel non trouvé"

**Solution:**
```bash
# Vérifier le chemin du fichier
ls -la Data/

# Vérifier le chemin dans .env
grep EXCEL_PATH .env
```

### L'API se lance mais pas de données

1. Vérifier le format du fichier Excel
2. Vérifier les en-têtes des colonnes: `COMMUNE`, `COORD_X`, `COORD_Y`, `Population_2023`
3. Consulter les logs: `tail -f app.log`

### Erreur de projection de coordonnées

**Solution:**
- Vérifier que les coordonnées sont en UTM Zone 28N (EPSG:32628)
- Voir `app/utils/projection.py` pour modifier les zones

### Performance lente

1. Augmenter `CACHE_TTL` dans `.env`
2. Utiliser PostgreSQL au lieu de SQLite
3. Ajouter des indexes sur les colonnes fréquemment requêtées

## Logs

Les logs sont enregistrés dans `app.log`:
```bash
# Voir les derniers logs
tail -f app.log

# Chercher les erreurs
grep ERROR app.log
```

## Support

Pour les questions ou problèmes, consultez:
- Documentation: http://localhost:8000/docs
- Code source: voir les fichiers dans `app/`
- Logs: `app.log`

## Licence

Projet PASTEF Saint-Louis
- `activites` : Enregistrement des activités

## 🛠️ Technologies utilisées

- **Backend** : FastAPI (Python)
- **Frontend** : HTML5, CSS3, JavaScript
- **Cartes** : Leaflet.js avec clustering
- **Base de données** : SQLite
- **Styling** : CSS Variables, Flexbox/Grid

## 📁 Structure du projet

```
ST Louis sig/
├── main.py                 # Application FastAPI
├── sig_saint_louis.db      # Base de données SQLite
├── Data/
│   ├── base de données .xlsx  # Données géographiques
│   └── Limites_communes.*     # Shapefiles quartiers
├── templates/
│   ├── index.html          # Interface principale
│   └── landing.html        # Page d'accueil
├── static/
│   ├── css/style.css       # Styles CSS
│   └── js/script.js        # JavaScript frontend
└── Notebooks/              # Analyses Jupyter
```

## 🔧 Développement

Pour modifier l'application :
1. Les templates sont dans `templates/`
2. Les styles dans `static/css/`
3. La logique frontend dans `static/js/`
4. L'API backend dans `main.py`

## 📞 Support

Application développée pour PASTEF - Gestion territoriale Saint-Louis.