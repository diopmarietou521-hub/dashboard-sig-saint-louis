# Démarrage Rapide

Commandes essentielles pour commencer avec le projet SIG Saint-Louis.

## 🏠 Installation (première fois)

```bash
# 1. Cloner le projet (si nécessaire)
cd /Users/macbookair/Desktop/ST\ Louis\ sig

# 2. Créer l'environnement virtuel
python3 -m venv .venv
source .venv/bin/activate  # Linux/macOS
# .venv\Scripts\activate  # Windows

# 3. Installer les dépendances
pip install -r requirements.txt

# 4. Créer le fichier .env
cp .env.example .env
# Éditer .env si nécessaire
```

## ▶️ Démarrer l'application

### Option 1: Développement rapide
```bash
# Activer l'environnement
source .venv/bin/activate

# Démarrer le serveur (avec rechargement automatique)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Accédez à http://localhost:8000
```

### Option 2: Script pratique
```bash
# Rendre le script exécutable (première fois)
chmod +x scripts/develop.sh

# Démarrer en développement
./scripts/develop.sh dev

# Ou avec toutes les dépendances
./scripts/develop.sh install-all
./scripts/develop.sh dev
```

### Option 3: Production
```bash
source .venv/bin/activate
gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker
```

## 🧪 Tests

```bash
# Activer l'environnement
source .venv/bin/activate

# Exécuter tous les tests
pytest tests/ -v

# Tests avec couverture
pytest tests/ --cov=app --cov-report=html

# Voir le rapport de couverture
open htmlcov/index.html  # macOS
# start htmlcov/index.html  # Windows
# xdg-open htmlcov/index.html  # Linux
```

## 📝 Formater et Linter le Code

```bash
source .venv/bin/activate

# Format (isort + black)
./scripts/develop.sh format

# Linter (flake8)
./scripts/develop.sh lint

# Type checking (mypy)
./scripts/develop.sh type-check
```

## 📋 Accès à l'Application

Une fois le serveur lancé (http://localhost:8000):

- **Interface** : http://localhost:8000/
- **API Health** : http://localhost:8000/health
- **Swagger UI** : http://localhost:8000/docs
- **ReDoc** : http://localhost:8000/redoc

## 🔌 API Endpoints

### Données
```bash
# Récupérer les données
curl http://localhost:8000/api/data

# Récupérer les statistiques
curl http://localhost:8000/api/stats
```

### Ventes
```bash
# Créer une vente
curl -X POST http://localhost:8000/api/ventes \
  -H "Content-Type: application/json" \
  -d '{"quartier": "Sor", "cartes": 100, "montant": 500000}'

# Récupérer les ventes
curl http://localhost:8000/api/ventes
```

### Visites
```bash
# Créer une visite
curl -X POST http://localhost:8000/api/visites \
  -H "Content-Type: application/json" \
  -d '{"quartier": "Sor", "date": "2024-05-16", "statut": "realisee"}'

# Récupérer les visites
curl http://localhost:8000/api/visites
```

### Activités
```bash
# Créer une activité
curl -X POST http://localhost:8000/api/activites \
  -H "Content-Type: application/json" \
  -d '{"type": "Sensibilisation", "quartier": "Sor", "participants": 50}'

# Récupérer les activités
curl http://localhost:8000/api/activites
```

## 🔧 Variables d'Environnement

Éditer `.env`:

```env
# Application
APP_NAME=SIG Saint-Louis API
DEBUG=False  # False en production!
LOG_LEVEL=INFO

# Base de données (future)
DATABASE_URL=postgresql://user:password@localhost/sig_saint_louis

# Fichiers de données
EXCEL_PATH=Data/base de données .xlsx

# API
API_HOST=127.0.0.1
API_PORT=8000
CORS_ORIGINS=*

# Cache
CACHE_TTL=3600
```

## 📚 Documentation

- **README.md** - Guide complet
- **ARCHITECTURE.md** - Détails techniques
- **CONTRIBUTING.md** - Bonnes pratiques
- **IMPROVEMENTS.md** - Améliorations apportées

## ❌ Dépannage

### "File not found: Data/base de données .xlsx"
```bash
# Vérifier que le fichier existe
ls -la Data/

# Vérifier le chemin dans .env
grep EXCEL_PATH .env
```

### "Port already in use"
```bash
# Changer le port dans app/config.py ou .env
# Ou tuer le processus:
lsof -i :8000  # Voir quel processus utilise le port
kill -9 <PID>
```

### Erreur d'importation
```bash
# S'assurer que l'environnement virtuel est activé
source .venv/bin/activate  # ou sur Windows: .venv\Scripts\activate

# Réinstaller les dépendances
pip install -r requirements.txt
```

## 🚀 Déploiement Production

```bash
# 1. Installer gunicorn
pip install gunicorn

# 2. Définir DEBUG=False dans .env

# 3. Démarrer avec gunicorn
gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 --access-logfile - --error-logfile -
```

## 📞 Support

Pour les problèmes:
1. Consulter les logs: `tail -f app.log`
2. Vérifier la configuration: `cat .env`
3. Exécuter les tests: `pytest tests/`
4. Consulter la documentation: voir README.md et ARCHITECTURE.md

---

**État actuel:** ✅ Prêt à démarrer

**Améliorations récentes:**
- ✅ Docstrings complètes
- ✅ Type hints partout
- ✅ Tests unitaires
- ✅ Configuration centralisée
- ✅ Documentation complète
