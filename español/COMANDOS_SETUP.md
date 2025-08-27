# 🚀 Guía de Comandos de Setup - Orden de Ejecución

Esta guía te muestra exactamente qué comandos ejecutar y en qué orden para configurar completamente el sistema.

## 📋 Prerrequisitos
- Node.js 18+ instalado
- MongoDB Server 8.0+ instalado en `D:\Program Files\MongoDB\Server\8.0\`
- PowerShell o Command Prompt como administrador

---

## 🔥 Setup Completo - Paso a Paso

### **Paso 1: Preparar el Entorno**
```bash
# Copiar archivo de configuración
Copy-Item .env.example .env

# Instalar dependencias
npm install
```

### **Paso 2: Configurar MongoDB Replica Set**
```bash
# Iniciar MongoDB replica set (3 instancias)
scripts\start-replica-set.bat

# Inicializar configuración del replica set
node scripts\init-replica-set.js
```

**✅ Resultado esperado:** 3 ventanas negras de MongoDB corriendo + mensaje de éxito

### **Paso 3: Poblar Base de Datos**
```bash
# Cargar datos de prueba
node seed-data.js
```

**✅ Resultado esperado:** Mensaje confirmando creación de empleadores, profesionales y vacantes

### **Paso 4: Iniciar Servidor GraphQL**
```bash
# Iniciar servidor en modo desarrollo
npm run dev

# O en modo producción
npm start
```

**✅ Resultado esperado:** Servidor corriendo en `http://localhost:4000/graphql`

---

## 📊 Comandos de Analytics (Opcionales)

### **Analytics Completo**
```bash
# Ejecutar suite completa de analytics
node run-analytics-poc.js full --workers 2 --export
```

### **Analytics Específicos**
```bash
# Solo análisis de distribución profesional
node run-analytics-poc.js distribution

# Solo análisis de brecha de habilidades
node run-analytics-poc.js skills-gap

# Prueba de rendimiento
node run-analytics-poc.js performance --verbose

# Estado del sistema
node run-analytics-poc.js status
```

---

## 🛠️ Comandos de Gestión

### **Verificar Estado del Sistema**
```bash
# Verificar replica set
node scripts\init-replica-set.js

# Ver procesos MongoDB corriendo
tasklist | findstr mongod

# Verificar puertos en uso
netstat -an | findstr :27017
```

### **Detener MongoDB**
```bash
# Detener todos los procesos MongoDB
taskkill /F /IM mongod.exe
```

### **Reiniciar MongoDB**
```bash
# Detener procesos existentes
taskkill /F /IM mongod.exe

# Esperar 3 segundos
timeout /t 3

# Reiniciar replica set
scripts\start-replica-set.bat

# Verificar inicialización
node scripts\init-replica-set.js
```

---

## 🔍 Comandos de Verificación

### **Probar GraphQL**
1. Abrir navegador en: `http://localhost:4000/graphql`
2. Ejecutar query de prueba:
```graphql
query GetEmployers {
  getEmployers {
    id
    name
    jobs_offered
  }
}
```

### **Verificar Datos**
```bash
# Reconectar y verificar datos
node seed-data.js
```

---

## ⚡ Flujo Rápido de Setup

**Para setup completo desde cero:**
```bash
# 1. Instalar dependencias
npm install

# 2. Configurar MongoDB
scripts\start-replica-set.bat
node scripts\init-replica-set.js

# 3. Cargar datos
node seed-data.js

# 4. Iniciar servidor
npm start
```

**Para reinicio rápido:**
```bash
# 1. Detener MongoDB
taskkill /F /IM mongod.exe

# 2. Reiniciar MongoDB
scripts\start-replica-set.bat

# 3. Iniciar servidor
npm start
```

---

## 🚨 Solución de Problemas

### **Error: "node not started with replication enabled"**
```bash
taskkill /F /IM mongod.exe
scripts\start-replica-set.bat
node scripts\init-replica-set.js
```

### **Error: "ECONNREFUSED"**
```bash
# Verificar que MongoDB esté corriendo
tasklist | findstr mongod

# Si no está corriendo:
scripts\start-replica-set.bat
```

### **Error: "Variable not provided" en GraphQL**
- Usar queries directos del README sin variables
- O asegurarse de usar el panel "Query Variables" en GraphQL Playground

### **Analytics no muestra datos**
```bash
# Recargar datos de prueba
node seed-data.js

# Ejecutar analytics
node run-analytics-poc.js full --workers 2
```

---

## 📝 URLs Importantes

- **GraphQL Playground**: `http://localhost:4000/graphql`
- **Connection String**: `mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0`

---

## ✅ Checklist de Verificación

- [ ] MongoDB replica set corriendo (3 procesos)
- [ ] Datos de prueba cargados
- [ ] Servidor GraphQL respondiendo
- [ ] Queries de prueba funcionando
- [ ] Analytics ejecutándose sin errores

**¡Sistema listo para usar!** 🎉
