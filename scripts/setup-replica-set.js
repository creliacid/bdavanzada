#!/usr/bin/env node

/**
 * MongoDB Replica Set Setup Script
 * Automates the creation and configuration of a MongoDB replica set
 */

const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');

class ReplicaSetManager {
    constructor() {
        this.replicaSetName = 'rs0';
        this.ports = [27017, 27018, 27019];
        this.dataDir = './data';
        this.logsDir = './logs';
        this.processes = [];
    }

    /**
     * Create necessary directories for replica set
     */
    async createDirectories() {
        console.log('📁 Creating directories...');
        
        const dirs = [
            this.dataDir,
            this.logsDir,
            `${this.dataDir}/rs0-0`,
            `${this.dataDir}/rs0-1`,
            `${this.dataDir}/rs0-2`
        ];

        dirs.forEach(dir => {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
                console.log(`   ✅ Created: ${dir}`);
            } else {
                console.log(`   ⚠️  Already exists: ${dir}`);
            }
        });
    }

    /**
     * Start MongoDB instances
     */
    async startMongoInstances() {
        console.log('🚀 Starting MongoDB instances...');
        
        const instances = [
            { port: 27017, dbpath: './data/rs0-0', logpath: './logs/rs0-0.log' },
            { port: 27018, dbpath: './data/rs0-1', logpath: './logs/rs0-1.log' },
            { port: 27019, dbpath: './data/rs0-2', logpath: './logs/rs0-2.log' }
        ];

        for (const instance of instances) {
            await this.startMongoInstance(instance);
        }

        // Wait for instances to be ready
        console.log('⏳ Waiting for instances to be ready...');
        await this.sleep(5000);
    }

    /**
     * Start a single MongoDB instance
     */
    startMongoInstance({ port, dbpath, logpath }) {
        return new Promise((resolve, reject) => {
            // Try different MongoDB paths for Windows
            const possiblePaths = [
                'mongod',
                'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
                'C:\\Program Files\\MongoDB\\Server\\6.0\\bin\\mongod.exe',
                'C:\\Program Files\\MongoDB\\Server\\5.0\\bin\\mongod.exe',
                'C:\\Program Files\\MongoDB\\Server\\4.4\\bin\\mongod.exe',
                'D:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe'
            ];

            const args = [
                '--replSet', this.replicaSetName,
                '--port', port.toString(),
                '--dbpath', dbpath,
                '--logpath', logpath,
                '--logappend',
                '--bind_ip', 'localhost'
            ];

            // Remove --fork on Windows as it's not supported
            if (process.platform !== 'win32') {
                args.push('--fork');
            }

            console.log(`   Starting MongoDB on port ${port}...`);
            
            let mongod;
            let pathIndex = 0;

            const tryNextPath = () => {
                if (pathIndex >= possiblePaths.length) {
                    reject(new Error('MongoDB not found. Please install MongoDB or add it to PATH'));
                    return;
                }

                const mongoPath = possiblePaths[pathIndex];
                console.log(`   Trying MongoDB path: ${mongoPath}`);
                
                mongod = spawn(mongoPath, args, { stdio: 'pipe' });
                
                mongod.on('error', (err) => {
                    if (err.code === 'ENOENT') {
                        pathIndex++;
                        tryNextPath();
                    } else {
                        reject(err);
                    }
                });

                mongod.on('spawn', () => {
                    console.log(`   ✅ MongoDB started on port ${port} using ${mongoPath}`);
                    // On Windows, we can't use --fork, so we resolve immediately
                    if (process.platform === 'win32') {
                        setTimeout(() => resolve(), 2000);
                    }
                });

                if (process.platform !== 'win32') {
                    mongod.on('close', (code) => {
                        if (code === 0) {
                            console.log(`   ✅ MongoDB started on port ${port}`);
                            resolve();
                        } else {
                            reject(new Error(`MongoDB failed with code ${code}`));
                        }
                    });
                }
            };

            tryNextPath();
        });
    }

    /**
     * Initialize replica set using Node.js MongoDB driver
     */
    async initializeReplicaSet() {
        console.log('🔧 Initializing replica set...');
        
        const { MongoClient } = require('mongodb');
        
        const config = {
            _id: this.replicaSetName,
            members: [
                { _id: 0, host: "localhost:27017", priority: 2 },
                { _id: 1, host: "localhost:27018", priority: 1 },
                { _id: 2, host: "localhost:27019", priority: 1 }
            ]
        };

        // Wait for primary MongoDB instance to be ready
        console.log('⏳ Waiting for MongoDB instances to be ready...');
        await this.waitForMongoDB('mongodb://localhost:27017', 30000);
        
        try {
            // Connect directly to the primary MongoDB instance
            const client = new MongoClient('mongodb://localhost:27017', {
                serverSelectionTimeoutMS: 5000,
                connectTimeoutMS: 5000
            });
            
            await client.connect();
            console.log('✅ Connected to MongoDB instance');
            
            // Get admin database
            const admin = client.db('admin');
            
            // Check if replica set is already initialized
            try {
                const status = await admin.command({ replSetGetStatus: 1 });
                console.log('ℹ️ Replica set already initialized:', status.set);
                await client.close();
                return;
            } catch (error) {
                // Replica set not initialized yet, continue with initialization
                console.log('📝 Replica set not initialized, proceeding...');
            }
            
            // Initialize replica set
            console.log('🚀 Initializing replica set with config:', JSON.stringify(config, null, 2));
            const result = await admin.command({ replSetInitiate: config });
            
            if (result.ok === 1) {
                console.log('✅ Replica set initialized successfully!');
                console.log('⏳ Waiting for replica set to stabilize...');
                
                // Wait for replica set to become ready
                await this.waitForReplicaSet(client);
                
            } else {
                throw new Error(`Failed to initialize replica set: ${JSON.stringify(result)}`);
            }
            
            await client.close();
            
        } catch (error) {
            console.error('❌ Error initializing replica set:', error.message);
            throw error;
        }
    }

    /**
     * Wait for MongoDB instance to be ready
     */
    async waitForMongoDB(uri, timeoutMs = 30000) {
        const { MongoClient } = require('mongodb');
        const startTime = Date.now();
        
        while (Date.now() - startTime < timeoutMs) {
            try {
                const client = new MongoClient(uri, {
                    serverSelectionTimeoutMS: 2000,
                    connectTimeoutMS: 2000
                });
                await client.connect();
                await client.close();
                return;
            } catch (error) {
                await new Promise(resolve => setTimeout(resolve, 1000));
            }
        }
        throw new Error(`MongoDB instance at ${uri} not ready after ${timeoutMs}ms`);
    }

    /**
     * Wait for replica set to stabilize
     */
    async waitForReplicaSet(client, timeoutMs = 60000) {
        const admin = client.db('admin');
        const startTime = Date.now();
        
        while (Date.now() - startTime < timeoutMs) {
            try {
                const status = await admin.command({ replSetGetStatus: 1 });
                const members = status.members || [];
                
                // Check if we have a primary and at least one secondary
                const primary = members.find(m => m.stateStr === 'PRIMARY');
                const secondaries = members.filter(m => m.stateStr === 'SECONDARY');
                
                if (primary && secondaries.length >= 1) {
                    console.log('✅ Replica set is ready!');
                    console.log(`   Primary: ${primary.name}`);
                    console.log(`   Secondaries: ${secondaries.map(s => s.name).join(', ')}`);
                    return;
                }
                
                console.log(`⏳ Waiting for replica set... Primary: ${primary ? primary.name : 'none'}, Secondaries: ${secondaries.length}`);
                
            } catch (error) {
                console.log('⏳ Replica set not ready yet...');
            }
            
            await new Promise(resolve => setTimeout(resolve, 2000));
        }
        
        throw new Error(`Replica set not ready after ${timeoutMs}ms`);
    }

    /**
     * Legacy method - kept for compatibility but not used
     */
    async initializeReplicaSetLegacy() {
        return new Promise((resolve, reject) => {
            // Try different MongoDB client paths for Windows
            const possibleClientPaths = [
                'mongo',
                'mongosh',
                'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongosh.exe',
                'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongo.exe',
                'D:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongosh.exe',
                'D:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongo.exe'
            ];

            let clientIndex = 0;

            const tryNextClient = () => {
                if (clientIndex >= possibleClientPaths.length) {
                    reject(new Error('MongoDB client (mongo/mongosh) not found. Please install MongoDB client or add it to PATH'));
                    return;
                }

                const clientPath = possibleClientPaths[clientIndex];
                console.log(`   Trying MongoDB client: ${clientPath}`);
                
                const mongo = spawn(clientPath, ['--port', '27017', '--eval', initCommand]);
                
                mongo.on('error', (err) => {
                    if (err.code === 'ENOENT') {
                        clientIndex++;
                        tryNextClient();
                    } else {
                        reject(err);
                    }
                });

                mongo.on('spawn', () => {
                    console.log(`   ✅ Using MongoDB client: ${clientPath}`);
                });

                mongo.stdout.on('data', (data) => {
                    console.log(`   ${data.toString().trim()}`);
                });

                mongo.stderr.on('data', (data) => {
                    console.error(`   ❌ ${data.toString().trim()}`);
                });

                mongo.on('close', (code) => {
                    if (code === 0) {
                        console.log('   ✅ Replica set initialized successfully');
                        resolve();
                    } else {
                        reject(new Error(`Replica set initialization failed with code ${code}`));
                    }
                });
            };

            tryNextClient();
        });
    }

    /**
     * Check replica set status using Node.js MongoDB driver
     */
    async checkStatus() {
        console.log('📊 Checking replica set status...');
        
        const { MongoClient } = require('mongodb');
        
        try {
            const client = new MongoClient('mongodb://localhost:27017', {
                serverSelectionTimeoutMS: 5000,
                connectTimeoutMS: 5000
            });
            
            await client.connect();
            const admin = client.db('admin');
            
            const status = await admin.command({ replSetGetStatus: 1 });
            
            console.log('✅ Replica Set Status:');
            console.log(`   Set Name: ${status.set}`);
            console.log(`   Members: ${status.members.length}`);
            
            status.members.forEach((member, index) => {
                console.log(`   ${index + 1}. ${member.name} - ${member.stateStr} (Health: ${member.health})`);
            });
            
            await client.close();
            
        } catch (error) {
            console.error('❌ Error checking replica set status:', error.message);
            throw error;
        }
    }

    /**
     * Stop all MongoDB instances
     */
    async stopAll() {
        console.log('🛑 Stopping all MongoDB instances...');
        
        // First try to stop via MongoDB admin command
        for (const port of this.ports) {
            try {
                await this.stopMongoInstance(port);
            } catch (error) {
                console.log(`   ⚠️ Could not gracefully stop instance on port ${port}: ${error.message}`);
            }
        }
        
        // Force kill any remaining MongoDB processes on our ports
        await this.forceKillMongoProcesses();
        
        // Wait a moment for processes to fully terminate
        await this.sleep(2000);
        
        console.log('✅ All instances stopped');
    }

    /**
     * Force kill MongoDB processes on specified ports
     */
    async forceKillMongoProcesses() {
        const { spawn } = require('child_process');
        
        for (const port of this.ports) {
            try {
                // Find and kill processes using the port
                const netstatProcess = spawn('netstat', ['-ano'], { stdio: 'pipe' });
                let output = '';
                
                netstatProcess.stdout.on('data', (data) => {
                    output += data.toString();
                });
                
                await new Promise((resolve) => {
                    netstatProcess.on('close', () => resolve());
                });
                
                // Parse netstat output to find PIDs using our ports
                const lines = output.split('\n');
                for (const line of lines) {
                    if (line.includes(`:${port} `) && line.includes('LISTENING')) {
                        const parts = line.trim().split(/\s+/);
                        const pid = parts[parts.length - 1];
                        
                        if (pid && pid !== '0') {
                            console.log(`   🔪 Force killing MongoDB process ${pid} on port ${port}`);
                            spawn('taskkill', ['/F', '/PID', pid], { stdio: 'ignore' });
                        }
                    }
                }
            } catch (error) {
                console.log(`   ⚠️ Could not force kill processes on port ${port}: ${error.message}`);
            }
        }
    }

    /**
     * Stop a single MongoDB instance
     */
    stopMongoInstance(port) {
        return new Promise((resolve, reject) => {
            const mongo = spawn('mongo', [
                '--port', port.toString(),
                '--eval', 'db.adminCommand("shutdown")'
            ]);

            mongo.on('close', (code) => {
                console.log(`   ✅ Stopped MongoDB on port ${port}`);
                resolve();
            });

            mongo.on('error', (err) => {
                reject(err);
            });
        });
    }

    /**
     * Utility function to sleep
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Main setup process
     */
    async setup() {
        try {
            console.log('🎯 MongoDB Replica Set Setup Starting...\n');
            
            // First, stop any existing MongoDB instances
            await this.stopAll();
            
            await this.createDirectories();
            await this.startMongoInstances();
            await this.waitForInstances();
            await this.initializeReplicaSet();
            
            console.log('\n✅ Replica set setup completed successfully!');
            console.log('🔗 Connection string: mongodb://localhost:27017,localhost:27018,localhost:27019/test?replicaSet=rs0');
            
        } catch (error) {
            console.error('❌ Setup failed:', error.message);
            throw error;
        }
    }

    /**
     * Cleanup process
     */
    async cleanup() {
        try {
            await this.stopAll();
            console.log('🧹 Cleanup completed');
        } catch (error) {
            console.error('❌ Cleanup failed:', error.message);
        }
    }
}

// Handle command line arguments
const args = process.argv.slice(2);
const manager = new ReplicaSetManager();

if (args.includes('--stop') || args.includes('-s')) {
    manager.cleanup();
} else if (args.includes('--status')) {
    manager.checkStatus();
} else {
    manager.setup();
}

// Handle process termination
process.on('SIGINT', async () => {
    console.log('\n🛑 Received SIGINT, cleaning up...');
    await manager.cleanup();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Received SIGTERM, cleaning up...');
    await manager.cleanup();
    process.exit(0);
});
