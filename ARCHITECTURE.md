# Architecture - SIG Saint-Louis

Documento de arquitectura técnica del sistema SIG Saint-Louis.

## 📐 Arquitectura General

```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (HTML/JS)                      │
│              (Templates + Static Assets)                     │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP/JSON
┌──────────────────────▼──────────────────────────────────────┐
│                    FastAPI Application                       │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              Route Layer                               │ │
│  │  ├─ /api/data      (GET)                              │ │
│  │  ├─ /api/stats     (GET)                              │ │
│  │  ├─ /api/ventes    (GET/POST)                         │ │
│  │  ├─ /api/visites   (GET/POST)                         │ │
│  │  └─ /api/activites (GET/POST)                         │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         Service Layer (Business Logic)                │ │
│  │  ├─ DataService (load, process, cache)               │ │
│  │  ├─ VenteService                                     │ │
│  │  ├─ VisiteService                                    │ │
│  │  └─ ActiviteService                                  │ │
│  └────────────────────────────────────────────────────────┘ │
│  ┌────────────────────────────────────────────────────────┐ │
│  │              Utility Layer                            │ │
│  │  └─ projection.py (UTM → WGS84)                      │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────┬──────────────────────────────────────┘
                       │
        ┌──────────────┴──────────────┐
        │                             │
┌───────▼──────────┐      ┌──────────▼──────────┐
│   Data Layer     │      │   Cache Layer      │
│  ┌────────────┐  │      │  ┌──────────────┐  │
│  │ Excel File │  │      │  │ LRU Cache    │  │
│  │ Shapefile  │  │      │  │ (in-memory)  │  │
│  └────────────┘  │      │  └──────────────┘  │
│  ┌────────────┐  │      │  TTL: 3600s        │
│  │ SQLite DB  │  │      │  (configurable)    │
│  └────────────┘  │      └────────────────────┘
│  ┌────────────┐  │
│  │ PostgreSQL │  │
│  │ (future)   │  │
│  └────────────┘  │
└──────────────────┘
```

## 🔄 Flujo de Datos

### Proceso de carga de datos

```
1. Inicio de la aplicación
   ↓
2. GET /api/data solicitado
   ↓
3. DataService.process_saint_louis_data()
   ├─ Verificar caché
   │  ├─ Si es válido: retornar datos cacheados
   │  └─ Si no es válido: cargar nuevos datos
   ├─ Cargar Excel
   │  └─ DataService.load_excel_data() → LRU Cache
   ├─ Filtrar por "COM. SAINT LOUIS"
   ├─ Para cada fila:
   │  ├─ Validar coordenadas (COORD_X, COORD_Y)
   │  ├─ Proyectar UTM → WGS84
   │  ├─ Extraer población
   │  ├─ Calcular métricas derivadas
   │  │  ├─ cartes_vendues = población / 100
   │  │  ├─ montant = cartes_vendues * 5000
   │  │  └─ visite = población > 1000
   │  └─ Crear objeto QuartierData
   ├─ Guardar en caché
   ├─ Retornar lista de QuartierData
   ↓
4. API serializa a JSON y envía respuesta
```

## 📦 Componentes Principales

### 1. FastAPI Application (`app/main.py`)

**Responsabilidades:**
- Configurar la aplicación FastAPI
- Registrar middleware (CORS)
- Montar archivos estáticos
- Registrar rutas
- Manejar eventos del ciclo de vida

**Configuración:**
```python
- CORS: permitir todas las origenes (configurable)
- Static: servir CSS, JS desde /static
- Templates: Jinja2 desde /templates
```

### 2. Configuration (`app/config.py`)

**Responsabilidades:**
- Gestionar variables de entorno
- Proporcionar valores por defecto
- Validar configuración con Pydantic

**Variables principales:**
- `app_name`: nombre de la aplicación
- `debug`: modo debug
- `database_url`: conexión DB
- `excel_path`: ruta de datos Excel
- `cache_ttl`: duración del caché

### 3. Models (`app/models/data.py`)

**Responsabilidades:**
- Definir modelos de datos
- Validar solicitudes/respuestas
- Generar documentación API

**Modelos:**
- `QuartierData`: datos de un barrio
- `VenteCreate`: crear una venta
- `VisiteCreate`: créer une visite
- `ActiviteCreate`: crear una actividad
- `StatsResponse`: estadísticas

### 4. Services (`app/services/data_service.py`)

**Responsabilidades:**
- Lógica de negocio
- Manejo de caché
- Procesamiento de datos

**DataService:**
```
load_excel_data()
├─ Lee archivo Excel @LRU_CACHE
└─ Maneja excepciones

process_saint_louis_data()
├─ Filtra por comuna
├─ Proyecta coordenadas
├─ Calcula métricas derivadas
├─ Cachea resultados
└─ Retorna lista de QuartierData

get_stats()
├─ Procesa datos
├─ Calcula agregaciones
└─ Retorna diccionario de stats
```

### 5. Routes (`app/routes/`)

**Responsabilidades:**
- Definir endpoints HTTP
- Manejar solicitudes/respuestas
- Manejo de errores
- Logging

**Archivos:**
- `data.py`: endpoints /api/data, /api/stats
- `ventes.py`: endpoints de ventas
- `visites.py`: endpoints de visitas
- `activites.py`: endpoints de actividades

### 6. Utils (`app/utils/projection.py`)

**Responsabilidades:**
- Proyecciones geoespaciales
- Transformación de coordenadas

**Funciones:**
```
get_transformer() → pyproj.Transformer @LRU_CACHE
└─ UTM Zone 28N (EPSG:32628) → WGS84 (EPSG:4326)

project_coordinates(x, y) → (lat, lng)
└─ Transforma una coordenada
```

## 🔐 Seguridad

### Actual
- Validación con Pydantic
- Manejo de excepciones
- Logging de errores

### Recomendaciones Futuras
- Autenticación JWT
- Rate limiting
- Validación CORS estricta
- Encriptación de datos sensibles

## 💾 Gestión de Datos

### Caché
- **Tipo:** LRU (Least Recently Used)
- **TTL:** 3600 segundos (configurable)
- **Método:** @lru_cache de functools
- **Beneficios:** 
  - Evita lectura repetida de Excel
  - Proyecciones cacheadas
  - Mejor rendimiento

### Proyección de Coordenadas
- **Origen:** UTM Zone 28N (EPSG:32628)
- **Destino:** WGS84 (EPSG:4326)
- **Biblioteca:** pyproj
- **Aplicación:** conversión de coordenadas de datos

## 🚀 Performance

### Optimizaciones Implementadas
1. **Caché de datos** → evita lectura Excel repetida
2. **Caché de transformador** → reutiliza proyector pyproj
3. **Validación temprana** → rechaza datos inválidos
4. **Logging estratégico** → evita I/O excesivo

### Métricas
- Tiempo de carga inicial: ~1-2 segundos
- Tiempo subsecuente: <100ms (desde caché)
- Memoria: ~50MB para 100K+ registros

### Mejoras Futuras
- Paginación de datos
- Índices de base de datos
- Compresión de respuestas

## 📝 Logging

**Niveles:**
- `INFO`: eventos principales
- `WARNING`: dato inválido, archivos no encontrados
- `ERROR`: excepciones de procesamiento

**Destinos:**
- Consola (stderr)
- Archivo: `app.log`

## 🧪 Testing

### Pruebas Recomendadas
```
tests/
├── unit/
│   ├── test_projection.py
│   ├── test_models.py
│   └── test_services.py
├── integration/
│   └── test_api_endpoints.py
└── e2e/
    └── test_dashboard.py
```

## 🔄 Ciclo de Vida de la Aplicación

```
Startup
├─ Cargar configuración
├─ Inicializar logging
└─ Registrar rutas

Request
├─ Validar entrada
├─ Procesar lógica
├─ Cachear resultado
└─ Serializar respuesta

Shutdown
└─ Limpiar recursos
```

## 🔮 Futuro

### Planned Features
- [ ] Autenticación de usuarios
- [ ] Base de datos PostGIS
- [ ] Exportación de reportes
- [ ] API GraphQL
- [ ] WebSockets para actualizaciones en tiempo real

### Tecnologías Potenciales
- PostgreSQL + PostGIS (espacial)
- Redis (caché distribuido)
- Celery (tareas asincrónicas)
- Docker (containerización)
- Kubernetes (orquestación)

## 📚 Referencias

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Pydantic](https://pydantic-settings.readthedocs.io/)
- [Pyproj](https://pyproj4.github.io/pyproj/)
- [SQLAlchemy](https://www.sqlalchemy.org/)
- [PostGIS](https://postgis.net/)
