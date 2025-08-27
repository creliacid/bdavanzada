# API de Inventario de Profesionales (GraphQL + MongoDB)

Servicio backend construido con Express, Apollo Server (GraphQL) y MongoDB (Mongoose) para gestionar empleadores, profesionales, vacantes laborales, postulaciones y un catálogo de profesiones.

## Stack Tecnológico
- Node.js + Express
- Apollo Server (GraphQL)
- MongoDB + Mongoose
- Worker Threads (para procesamiento distribuido)
- MapReduce (para análisis a gran escala)

## Requisitos Previos
- Node.js 18+
- MongoDB ejecutándose localmente o URI de MongoDB
- Para características de replica set: MongoDB 4.0+ con soporte para replica set
- Para análisis: Recursos suficientes del sistema para worker threads

## Configuración Rápida
1. Copiar el ejemplo de variables de entorno:
   ```bash
   cp .env.example .env
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Ejecutar en desarrollo:
   ```bash
   npm run dev
   ```

El servidor estará disponible en: `http://localhost:4000/graphql`

## Características Avanzadas

### 🔧 Configuración de MongoDB Replica Set
Para alta disponibilidad y tolerancia a fallos:
```bash
# Configuración automatizada de replica set
node scripts/setup-replica-set.js

# Detener replica set
node scripts/setup-replica-set.js --stop

# Verificar estado
node scripts/setup-replica-set.js --status
```

### 📊 PoC de Análisis Distribuido
Análisis avanzado usando MapReduce y Worker Threads:
```bash
# Suite completa de análisis
node run-analytics-poc.js full --workers 4 --export

# Análisis de distribución profesional
node run-analytics-poc.js distribution

# Análisis de brecha de habilidades
node run-analytics-poc.js skills-gap

# Prueba de comparación de rendimiento
node run-analytics-poc.js performance --verbose

# Estado del sistema
node run-analytics-poc.js status
```

### 🚀 Datos de Prueba
Poblar la base de datos con datos de ejemplo:
```bash
node seed-data.js
```

## Variables de entorno
- `MONGO_URI`: Cadena de conexión MongoDB. Por defecto: `mongodb://localhost:27017/professionalsDB`
- `PORT`: Puerto de la API. Por defecto: `4000`

## Guía Detallada de Implementación

### Reporte 1: Lista de Empleadores
```graphql
query GetEmployers {
  getEmployers {
    id
    identification
    name
    jobs_offered
    type
    canton
  }
}
```

### Reporte 2: Profesional por Identificación
**Opción A - Query directo (recomendado):**
```graphql
query GetProfessionalByIdentification {
  getProfessionalByIdentification(identification: "1-1234-5678") {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```

**Opción B - Con variables:**
```graphql
query GetProfessionalByIdentification($identification: String!) {
  getProfessionalByIdentification(identification: $identification) {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```
Variables:
```json
{
  "identification": "1-1234-5678"
}
```

**Identificaciones válidas para probar:**
- `"1-1234-5678"` (Ana García)
- `"2-2345-6789"` (Carlos Rodríguez)  
- `"3-3456-7890"` (María López)
- `"4-4567-8901"` (José Martínez)
- `"5-5678-9012"` (Laura Fernández)
- `"6-6789-0123"` (Roberto Chen)

### Reporte 3: Inventario de Vacantes
```graphql
query GetVacancies {
  getVacancies {
    id
    title
    description
    employer_id
    area
    canton
  }
}
```

### Reporte 4: Postulantes por Área
**Opción A - Query directo (recomendado):**
```graphql
query GetApplicantsByArea {
  getApplicantsByArea(area: "Ingeniería de Software") {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```

**Opción B - Con variables:**
```graphql
query GetApplicantsByArea($area: String!) {
  getApplicantsByArea(area: $area) {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```
Variables:
```json
{
  "area": "Ingeniería de Software"
}
```

**Áreas válidas para probar:**
- `"Ingeniería de Software"`
- `"Medicina"`
- `"Derecho"`
- `"Arquitectura"`
- `"Marketing Digital"`
- `"Contabilidad"`
- `"Psicología"`

### Reporte 5: Conteo por Área
```graphql
query GetProfessionalsCountByArea {
  getProfessionalsCountByArea {
    area
    count
    percentage
  }
}
```

### Reporte 6: Conteo por Género
```graphql
query GetProfessionalsCountByGender {
  getProfessionalsCountByGender {
    male
    female
    other
    total
  }
}
```

## Estructura del proyecto
- `src/index.js`: Punto de entrada de la aplicación
- `config/db.js`: Conexión a la base de datos
- `schemas/typeDefs.js`: Esquema GraphQL
- `resolvers/resolvers.js`: Lógica de negocio
- `models/`: Modelos Mongoose
- `scripts/setup-replica-set.js`: Configuración automatizada de MongoDB replica set
- `analytics/`: Implementación de procesamiento distribuido
  - `mapreduce-jobs/`: Trabajos de análisis MapReduce
  - `workers/`: Implementación de pool de worker threads
  - `analytics-orchestrator.js`: Coordina el procesamiento distribuido
- `run-analytics-poc.js`: Ejecutor principal del PoC de análisis
- `seed-data.js`: Script de poblado de base de datos

## Características Avanzadas de Análisis

### Trabajos MapReduce
- **Análisis de Distribución Profesional**: Analiza la distribución de profesionales por áreas, cantones y demografía
- **Análisis de Brecha de Habilidades**: Compara la demanda laboral vs la oferta profesional para identificar brechas del mercado

### Pool de Worker Threads
- **Procesamiento Paralelo**: Distribuye tareas computacionales pesadas entre múltiples worker threads
- **Optimización de Rendimiento**: Mejora significativamente el tiempo de procesamiento para grandes conjuntos de datos
- **Gestión de Recursos**: Cola inteligente de tareas y asignación de workers

### Orquestador de Análisis
- **Coordinación Distribuida**: Gestiona trabajos MapReduce y worker threads
- **Generación de Reportes**: Exporta reportes de análisis comprensivos
- **Monitoreo de Rendimiento**: Rastrea tiempos de ejecución y rendimiento del sistema

## Características destacadas
- Catálogo de profesiones para validación
- Límite de 3 postulaciones por mes por profesional
- Validación de referencias entre colecciones
- Configuración de replica set para alta disponibilidad
- Características de análisis requieren recursos suficientes del sistema

## Notas y recomendaciones
- Los cantones están modelados como enum en GraphQL; asegurar que los valores almacenados en MongoDB coincidan
- Para despliegues de producción, usar la configuración de replica set para alta disponibilidad
- Las características de análisis requieren recursos suficientes del sistema; ajustar el número de workers según los núcleos de CPU disponibles

## Licencia
ISC
