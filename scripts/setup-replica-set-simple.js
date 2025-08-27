/**
 * Simplified MongoDB Replica Set Setup Script
 * This script provides a more reliable approach to setting up MongoDB replica sets
 */

const { spawn } = require('child_process');
const fs = require('fs').promises;
const path = require('path');

class SimpleReplicaSetManager {
    constructor() {
        this.replicaSetName = 'rs0';
        this.ports = [27017, 27018, 27019];
        this.baseDir = process.cwd();
    }

    /**
     * Main setup process
     */
    async setup() {
        try {
            console.log('🎯 Simple MongoDB Replica Set Setup Starting...\n');
            
            console.log('📋 MANUAL SETUP INSTRUCTIONS:');
            console.log('1. Stop any existing MongoDB services');
            console.log('2. Run the following commands in separate terminals:\n');
            
            // Generate startup commands
            for (let i = 0; i < this.ports.length; i++) {
                const port = this.ports[i];
                const dbpath = path.join(this.baseDir, 'data', `rs0-${i}`);
                const logpath = path.join(this.baseDir, 'logs', `rs0-${i}.log`);
                
                console.log(`Terminal ${i + 1}:`);
                console.log(`"D:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe" --replSet ${this.replicaSetName} --port ${port} --dbpath "${dbpath}" --logpath "${logpath}" --logappend --bind_ip localhost\n`);
            }
            
            console.log('3. After all instances are running, execute the replica set initialization:\n');
            console.log('REPLICA SET INITIALIZATION:');
            console.log('Connect to primary MongoDB instance:');
            console.log('"D:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongosh.exe" --port 27017\n');
            
            console.log('Run this command in the MongoDB shell:');
            console.log(`rs.initiate({
  _id: "${this.replicaSetName}",
  members: [
    { _id: 0, host: "localhost:27017", priority: 2 },
    { _id: 1, host: "localhost:27018", priority: 1 },
    { _id: 2, host: "localhost:27019", priority: 1 }
  ]
})\n`);
            
            console.log('4. Verify replica set status:');
            console.log('rs.status()\n');
            
            console.log('5. Connection string for your application:');
            console.log('mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0\n');
            
            // Try automated setup as well
            console.log('🤖 Attempting automated setup...\n');
            await this.createDirectories();
            await this.attemptAutomatedSetup();
            
        } catch (error) {
            console.error('❌ Automated setup failed:', error.message);
            console.log('\n💡 Please follow the manual instructions above.');
        }
    }

    /**
     * Create necessary directories
     */
    async createDirectories() {
        console.log('📁 Creating directories...');
        
        const dirs = [
            'data',
            'logs',
            'data/rs0-0',
            'data/rs0-1',
            'data/rs0-2'
        ];

        for (const dir of dirs) {
            const dirPath = path.join(this.baseDir, dir);
            try {
                await fs.mkdir(dirPath, { recursive: true });
                console.log(`   ✅ Created: ${dir}`);
            } catch (error) {
                if (error.code === 'EEXIST') {
                    console.log(`   ⚠️  Already exists: ${dir}`);
                } else {
                    throw error;
                }
            }
        }
    }

    /**
     * Attempt automated setup
     */
    async attemptAutomatedSetup() {
        console.log('🚀 Starting MongoDB instances...');
        
        const mongodPath = 'D:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
        const processes = [];
        
        for (let i = 0; i < this.ports.length; i++) {
            const port = this.ports[i];
            const dbpath = path.join(this.baseDir, 'data', `rs0-${i}`);
            const logpath = path.join(this.baseDir, 'logs', `rs0-${i}.log`);
            
            const args = [
                '--replSet', this.replicaSetName,
                '--port', port.toString(),
                '--dbpath', dbpath,
                '--logpath', logpath,
                '--logappend',
                '--bind_ip', 'localhost'
            ];
            
            try {
                console.log(`   Starting MongoDB on port ${port}...`);
                const mongod = spawn(mongodPath, args, { 
                    stdio: 'ignore',
                    detached: true 
                });
                
                mongod.unref(); // Allow parent process to exit
                processes.push({ port, pid: mongod.pid });
                
                console.log(`   ✅ MongoDB started on port ${port} (PID: ${mongod.pid})`);
                
                // Wait between starts
                await this.sleep(2000);
                
            } catch (error) {
                console.error(`   ❌ Failed to start MongoDB on port ${port}:`, error.message);
            }
        }
        
        if (processes.length === 3) {
            console.log('\n⏳ Waiting for instances to be ready...');
            await this.sleep(5000);
            
            console.log('🔧 Attempting replica set initialization...');
            await this.initializeReplicaSet();
        }
    }

    /**
     * Initialize replica set using Node.js MongoDB driver
     */
    async initializeReplicaSet() {
        const { MongoClient } = require('mongodb');
        
        const config = {
            _id: this.replicaSetName,
            members: [
                { _id: 0, host: "localhost:27017", priority: 2 },
                { _id: 1, host: "localhost:27018", priority: 1 },
                { _id: 2, host: "localhost:27019", priority: 1 }
            ]
        };

        try {
            const client = new MongoClient('mongodb://localhost:27017', {
                serverSelectionTimeoutMS: 10000,
                connectTimeoutMS: 10000
            });
            
            await client.connect();
            console.log('✅ Connected to MongoDB instance');
            
            const admin = client.db('admin');
            
            // Check if replica set is already initialized
            try {
                const status = await admin.command({ replSetGetStatus: 1 });
                console.log('ℹ️ Replica set already initialized:', status.set);
                await client.close();
                return;
            } catch (error) {
                console.log('📝 Replica set not initialized, proceeding...');
            }
            
            // Initialize replica set
            console.log('🚀 Initializing replica set...');
            const result = await admin.command({ replSetInitiate: config });
            
            if (result.ok === 1) {
                console.log('✅ Replica set initialized successfully!');
                console.log('⏳ Waiting for replica set to stabilize...');
                
                // Wait for replica set to become ready
                await this.waitForReplicaSet(client);
                console.log('\n✅ Replica set setup completed successfully!');
                console.log('🔗 Connection string: mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0');
                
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
     * Wait for replica set to stabilize
     */
    async waitForReplicaSet(client, timeoutMs = 60000) {
        const admin = client.db('admin');
        const startTime = Date.now();
        
        while (Date.now() - startTime < timeoutMs) {
            try {
                const status = await admin.command({ replSetGetStatus: 1 });
                const members = status.members || [];
                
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
            
            await this.sleep(3000);
        }
        
        throw new Error(`Replica set not ready after ${timeoutMs}ms`);
    }

    /**
     * Sleep utility
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * Stop all MongoDB instances
     */
    async stopAll() {
        console.log('🛑 To stop MongoDB instances, run:');
        console.log('taskkill /F /IM mongod.exe');
        console.log('\nOr stop each process individually using Task Manager');
    }
}

// CLI interface
if (require.main === module) {
    const manager = new SimpleReplicaSetManager();
    
    const command = process.argv[2] || 'setup';
    
    switch (command) {
        case 'setup':
            manager.setup().catch(error => {
                console.error('❌ Setup failed:', error.message);
                process.exit(1);
            });
            break;
        case 'stop':
            manager.stopAll();
            break;
        default:
            console.log('Usage: node setup-replica-set-simple.js [setup|stop]');
    }
}

module.exports = SimpleReplicaSetManager;
