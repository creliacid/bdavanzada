# Guía de Configuración de Replica Set MongoDB

## Resumen General
Esta guía explica cómo configurar un Replica Set de MongoDB para alta disponibilidad y tolerancia a fallos en la API de Inventario de Profesionales.

## Requisitos Previos
- MongoDB instalado localmente o Docker
- Al menos 3 instancias MongoDB para replica set apropiado
- Acceso administrativo a MongoDB

## Método 1: Instancias MongoDB Locales

### Paso 1: Crear Directorios de Datos
```bash
# Crear directorios para cada miembro del replica set
mkdir -p ./data/rs0-0 ./data/rs0-1 ./data/rs0-2
mkdir -p ./logs
```

### Paso 2: Iniciar Instancias MongoDB
```bash
# Nodo primario (Puerto 27017)
mongod --replSet rs0 --port 27017 --dbpath ./data/rs0-0 --logpath ./logs/rs0-0.log --fork

# Nodo secundario 1 (Puerto 27018)
mongod --replSet rs0 --port 27018 --dbpath ./data/rs0-1 --logpath ./logs/rs0-1.log --fork

# Nodo secundario 2 (Puerto 27019)
mongod --replSet rs0 --port 27019 --dbpath ./data/rs0-2 --logpath ./logs/rs0-2.log --fork
```

### Paso 3: Inicializar Replica Set
```bash
# Conectar al nodo primario
mongo --port 27017

# Inicializar replica set
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017", priority: 2 },
    { _id: 1, host: "localhost:27018", priority: 1 },
    { _id: 2, host: "localhost:27019", priority: 1 }
  ]
})

# Verificar estado del replica set
rs.status()
```

### Paso 4: Actualizar Configuración de Aplicación
Actualizar tu archivo `.env`:
```env
# Cadena de conexión MongoDB Replica Set
MONGO_URI=mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0&readPreference=secondaryPreferred

# Puerto del servidor
PORT=4000
```

## Método 2: Configuración Docker Compose

### Paso 1: Crear docker-compose.yml
```yaml
version: '3.8'

services:
  mongo-primary:
    image: mongo:7.0
    container_name: mongo-primary
    command: mongod --replSet rs0 --port 27017
    ports:
      - "27017:27017"
    volumes:
      - mongo-primary-data:/data/db
    networks:
      - mongo-cluster

  mongo-secondary1:
    image: mongo:7.0
    container_name: mongo-secondary1
    command: mongod --replSet rs0 --port 27017
    ports:
      - "27018:27017"
    volumes:
      - mongo-secondary1-data:/data/db
    networks:
      - mongo-cluster

volumes:
  mongo-primary-data:
  mongo-secondary1-data:

networks:
  mongo-cluster:
    driver: bridge
```

## Pruebas de Alta Disponibilidad

### Paso 1: Probar Operaciones Normales
```bash
# Iniciar tu aplicación
npm run dev

# Ejecutar datos de prueba
node seed-data.js

# Probar consultas GraphQL en http://localhost:4000/graphql
```

### Paso 2: Simular Falla del Primario
```bash
# Detener nodo primario
# Para configuración local:
kill $(ps aux | grep 'mongod.*27017' | awk '{print $2}')

# Para configuración Docker:
docker stop mongo-primary

# Tu aplicación debería continuar funcionando con nodos secundarios
```

Esta configuración de replica set proporciona alta disponibilidad, failover automático y mejor rendimiento de lectura para la API de Inventario de Profesionales.
