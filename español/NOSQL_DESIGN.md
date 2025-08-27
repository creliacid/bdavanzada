# Documento de Diseño de Base de Datos NoSQL

## Resumen General
Este documento describe el diseño de base de datos NoSQL para la API de Inventario de Profesionales usando MongoDB.

## Base de Datos: professionalsDB

### Diseño de Colecciones

#### 1. employers (empleadores)
**Propósito**: Almacenar información sobre empresas e individuos que ofrecen trabajos

**Esquema:**
```javascript
{
  _id: ObjectId,
  type: String, // enum: ['Individual', 'Company']
  name: String, // requerido
  identification: String, // requerido, único
  canton: String, // enum: ['PUNTARENAS', 'ESPARZA', 'MONTE_DE_ORO']
  jobs_offered: [String]
}
```

**Índices:**
- `{ identification: 1 }` - Índice único para búsquedas rápidas
- `{ canton: 1 }` - Para filtrado por cantón

#### 2. professionals (profesionales)
**Propósito**: Almacenar perfiles profesionales y currículums

**Esquema:**
```javascript
{
  _id: ObjectId,
  name: String, // requerido
  identification: String, // requerido, único
  canton: String, // enum Canton
  professions: [String], // validado contra catálogo
  gender: String, // enum: ['male', 'female', 'other']
  resume: {
    degrees: [String],
    experience: [{
      company: String,
      position: String,
      years: Number
    }]
  },
  applications: [String] // IDs de vacantes
}
```

**Índices:**
- `{ identification: 1 }` - Único para búsqueda
- `{ professions: 1 }` - Para consultas por profesión
- `{ canton: 1 }` - Filtrado geográfico
- `{ gender: 1 }` - Reportes demográficos

#### 3. jobvacancies (vacantes laborales)
**Propósito**: Almacenar ofertas de trabajo

**Esquema:**
```javascript
{
  _id: ObjectId,
  title: String, // requerido
  description: String, // requerido
  employer_id: String, // referencia a employers
  area: String, // validado contra catálogo profesiones
  canton: String // enum Canton
}
```

**Índices:**
- `{ area: 1 }` - Búsquedas por área
- `{ canton: 1 }` - Filtrado geográfico
- `{ employer_id: 1 }` - Trabajos por empleador

#### 4. applications (postulaciones)
**Propósito**: Rastrear postulaciones laborales

**Esquema:**
```javascript
{
  _id: ObjectId,
  professional_id: String, // referencia a professionals
  jobvacancy_id: String, // referencia a jobvacancies
  date_applied: Date, // fecha de postulación
  status: String // enum: ['pending', 'accepted', 'rejected']
}
```

**Índices:**
- `{ professional_id: 1, date_applied: 1 }` - Límite mensual
- `{ jobvacancy_id: 1 }` - Postulaciones por vacante
- `{ status: 1 }` - Filtrado por estado

#### 5. professions (profesiones)
**Propósito**: Catálogo de áreas profesionales válidas

**Esquema:**
```javascript
{
  _id: ObjectId,
  name: String // requerido, único
}
```

**Índices:**
- `{ name: 1 }` - Único para validación rápida

## Decisiones de Diseño

### Referencias String vs ObjectId
**Actual**: Referencias string para flexibilidad
**Futuro**: Considerar ObjectId con `ref` para integridad

### Documentos Embebidos
**Resume embebido**: Mejor rendimiento para datos acoplados
**Aplicaciones separadas**: Permite consultas complejas

### Validación de Enums
**Canton**: Validado en Mongoose y GraphQL
**Beneficio**: Consistencia de datos geográficos

### Límite de Postulaciones
**Implementación**: Lógica en resolvers con consultas por fecha
**Beneficio**: Flexibilidad y rastro de auditoría

## Consideraciones de Rendimiento

### Patrones de Consulta
1. Búsquedas por identificación: O(1) con índice único
2. Búsquedas por área: O(log n) con índice
3. Filtrado por cantón: O(log n) con índice
4. Conteo mensual: O(log n) con índice compuesto

### Escalabilidad
1. **Sharding**: Por cantón para distribución geográfica
2. **Réplicas de lectura**: Para reportes
3. **Agregaciones**: Para estadísticas complejas
4. **Pool de conexiones**: Optimización de conexiones

## Reglas de Integridad

### Validaciones de Aplicación
1. **Catálogo de profesiones**: Todas las áreas deben existir
2. **Límite mensual**: 3 postulaciones máximo por mes
3. **Referencias**: Verificación de existencia
4. **Enums**: Validación de valores Canton

### Restricciones de BD
1. **Únicos**: identification en employers y professionals
2. **Requeridos**: Campos críticos marcados
3. **Enums**: Restricciones de valores válidos

## Estrategia de Respaldo
1. **Respaldos diarios**: Snapshots completos
2. **Point-in-time**: Logs de transacciones
3. **Replica Set**: Alta disponibilidad
4. **Distribución**: Réplicas geográficas

## Seguridad
1. **Conexión**: Encriptación TLS
2. **Autenticación**: Usuarios MongoDB
3. **Autorización**: Control basado en roles
4. **Sanitización**: Validación de entrada
5. **Auditoría**: Logging de modificaciones
