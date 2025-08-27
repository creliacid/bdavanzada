# MongoDB Replica Set Configuration Guide

## Overview
This guide explains how to configure a MongoDB Replica Set for high availability and fault tolerance in the Professionals Inventory API.

## Prerequisites
- MongoDB installed locally or Docker
- At least 3 MongoDB instances for proper replica set
- Administrative access to MongoDB

## Method 1: Local MongoDB Instances

### Step 1: Create Data Directories
```bash
# Create directories for each replica set member
mkdir -p ./data/rs0-0 ./data/rs0-1 ./data/rs0-2
mkdir -p ./logs
```

### Step 2: Start MongoDB Instances
```bash
# Primary node (Port 27017)
mongod --replSet rs0 --port 27017 --dbpath ./data/rs0-0 --logpath ./logs/rs0-0.log --fork

# Secondary node 1 (Port 27018)
mongod --replSet rs0 --port 27018 --dbpath ./data/rs0-1 --logpath ./logs/rs0-1.log --fork

# Secondary node 2 (Port 27019)
mongod --replSet rs0 --port 27019 --dbpath ./data/rs0-2 --logpath ./logs/rs0-2.log --fork
```

### Step 3: Initialize Replica Set
```bash
# Connect to primary node
mongo --port 27017

# Initialize replica set
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "localhost:27017", priority: 2 },
    { _id: 1, host: "localhost:27018", priority: 1 },
    { _id: 2, host: "localhost:27019", priority: 1 }
  ]
})

# Check replica set status
rs.status()
```

### Step 4: Update Application Configuration
Update your `.env` file:
```env
# MongoDB Replica Set connection string
MONGO_URI=mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0&readPreference=secondaryPreferred

# Server port
PORT=4000
```

## Method 2: Docker Compose Setup

### Step 1: Create docker-compose.yml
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

  mongo-secondary2:
    image: mongo:7.0
    container_name: mongo-secondary2
    command: mongod --replSet rs0 --port 27017
    ports:
      - "27019:27017"
    volumes:
      - mongo-secondary2-data:/data/db
    networks:
      - mongo-cluster

  mongo-setup:
    image: mongo:7.0
    container_name: mongo-setup
    depends_on:
      - mongo-primary
      - mongo-secondary1
      - mongo-secondary2
    volumes:
      - ./scripts:/scripts
    networks:
      - mongo-cluster
    entrypoint: ["bash", "/scripts/setup-replica-set.sh"]

volumes:
  mongo-primary-data:
  mongo-secondary1-data:
  mongo-secondary2-data:

networks:
  mongo-cluster:
    driver: bridge
```

### Step 2: Create Setup Script
Create `scripts/setup-replica-set.sh`:
```bash
#!/bin/bash

echo "Waiting for MongoDB instances to start..."
sleep 10

echo "Initiating replica set..."
mongo --host mongo-primary:27017 <<EOF
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "mongo-primary:27017", priority: 2 },
    { _id: 1, host: "mongo-secondary1:27017", priority: 1 },
    { _id: 2, host: "mongo-secondary2:27017", priority: 1 }
  ]
})
EOF

echo "Replica set configuration completed!"
```

### Step 3: Start Docker Services
```bash
# Make setup script executable
chmod +x scripts/setup-replica-set.sh

# Start all services
docker-compose up -d

# Check replica set status
docker exec -it mongo-primary mongo --eval "rs.status()"
```

### Step 4: Update Application Configuration for Docker
```env
# MongoDB Replica Set connection string for Docker
MONGO_URI=mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0&readPreference=secondaryPreferred

# Server port
PORT=4000
```

## Testing High Availability

### Step 1: Test Normal Operations
```bash
# Start your application
npm run dev

# Run seed data
node seed-data.js

# Test GraphQL queries at http://localhost:4000/graphql
```

### Step 2: Simulate Primary Failure
```bash
# Stop primary node
# For local setup:
kill $(ps aux | grep 'mongod.*27017' | awk '{print $2}')

# For Docker setup:
docker stop mongo-primary

# Your application should continue working with secondary nodes
```

### Step 3: Test Automatic Failover
```javascript
// Add this test to your application
const mongoose = require('mongoose');

mongoose.connection.on('connected', () => {
  console.log('✅ Connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ MongoDB connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️ MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('🔄 MongoDB reconnected');
});
```

## Monitoring and Maintenance

### Health Check Queries
```javascript
// Add to your GraphQL schema for monitoring
type Query {
  healthCheck: String
  dbStatus: String
}

// Add to resolvers
const resolvers = {
  Query: {
    healthCheck: () => "API is running",
    dbStatus: async () => {
      try {
        await mongoose.connection.db.admin().ping();
        return "Database connected";
      } catch (error) {
        return `Database error: ${error.message}`;
      }
    }
  }
}
```

### Backup Strategy
```bash
# Create backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="./backups"

mkdir -p $BACKUP_DIR

# Backup from primary node
mongodump --host localhost:27017 --db professionalsDB --out $BACKUP_DIR/backup_$DATE

echo "Backup completed: $BACKUP_DIR/backup_$DATE"
```

## Performance Optimization

### Read Preferences
```javascript
// Update your Mongoose connection
const mongoose = require('mongoose');

const options = {
  readPreference: 'secondaryPreferred', // Read from secondary when possible
  readConcern: { level: 'majority' },   // Ensure read consistency
  writeConcern: { w: 'majority', j: true } // Ensure write durability
};

mongoose.connect(process.env.MONGO_URI, options);
```

### Connection Pooling
```javascript
// Optimize connection pool
const options = {
  maxPoolSize: 10,        // Maximum connections
  minPoolSize: 5,         // Minimum connections
  maxIdleTimeMS: 30000,   // Close connections after 30s of inactivity
  serverSelectionTimeoutMS: 5000, // How long to try selecting a server
  socketTimeoutMS: 45000, // How long a send or receive on a socket can take
};
```

## Troubleshooting

### Common Issues
1. **Replica set not initializing**: Check network connectivity between nodes
2. **Primary election issues**: Verify priority settings and majority votes
3. **Connection string errors**: Ensure proper replica set name and member hosts
4. **Write concern failures**: Check if majority of nodes are available

### Useful Commands
```bash
# Check replica set configuration
rs.conf()

# Check replica set status
rs.status()

# Force a member to become primary (emergency only)
rs.stepDown()

# Add a new member
rs.add("localhost:27020")

# Remove a member
rs.remove("localhost:27020")
```

## Security Considerations
1. **Authentication**: Enable authentication on all replica set members
2. **Authorization**: Use role-based access control
3. **Network Security**: Use firewalls and VPNs for production
4. **TLS/SSL**: Enable encryption for inter-node communication
5. **Keyfile Authentication**: Use keyfiles for internal authentication

This replica set configuration provides high availability, automatic failover, and improved read performance for the Professionals Inventory API.
