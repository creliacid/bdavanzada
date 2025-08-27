/**
 * Initialize MongoDB Replica Set using Node.js
 */

const { MongoClient } = require('mongodb');

async function initializeReplicaSet() {
    console.log('🔧 Initializing MongoDB Replica Set...');
    
    const config = {
        _id: "rs0",
        members: [
            { _id: 0, host: "localhost:27017", priority: 2 },
            { _id: 1, host: "localhost:27018", priority: 1 },
            { _id: 2, host: "localhost:27019", priority: 1 }
        ]
    };

    try {
        // Connect to primary MongoDB instance
        const client = new MongoClient('mongodb://localhost:27017', {
            serverSelectionTimeoutMS: 10000,
            connectTimeoutMS: 10000
        });
        
        console.log('📡 Connecting to MongoDB...');
        await client.connect();
        console.log('✅ Connected to MongoDB instance');
        
        // Get admin database
        const admin = client.db('admin');
        
        // Check if replica set is already initialized
        try {
            const status = await admin.command({ replSetGetStatus: 1 });
            console.log('ℹ️ Replica set already initialized:', status.set);
            console.log('✅ Replica set is working!');
            
            // Show current status
            const members = status.members || [];
            const primary = members.find(m => m.stateStr === 'PRIMARY');
            const secondaries = members.filter(m => m.stateStr === 'SECONDARY');
            
            console.log('\n📊 Current Status:');
            console.log(`   Primary: ${primary ? primary.name : 'none'}`);
            console.log(`   Secondaries: ${secondaries.map(s => s.name).join(', ')}`);
            
            await client.close();
            return;
        } catch (error) {
            // Replica set not initialized yet, continue with initialization
            console.log('📝 Replica set not initialized, proceeding...');
        }
        
        // Initialize replica set
        console.log('🚀 Initializing replica set with config:');
        console.log(JSON.stringify(config, null, 2));
        
        const result = await admin.command({ replSetInitiate: config });
        
        if (result.ok === 1) {
            console.log('✅ Replica set initialized successfully!');
            console.log('⏳ Waiting for replica set to stabilize...');
            
            // Wait for replica set to become ready
            await waitForReplicaSet(client);
            
            console.log('\n🎉 Replica set setup completed successfully!');
            console.log('🔗 Connection string: mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0');
            
        } else {
            throw new Error(`Failed to initialize replica set: ${JSON.stringify(result)}`);
        }
        
        await client.close();
        
    } catch (error) {
        console.error('❌ Error:', error.message);
        
        if (error.message.includes('ECONNREFUSED')) {
            console.log('\n💡 MongoDB no está corriendo. Ejecuta primero:');
            console.log('   scripts\\start-replica-set.bat');
        } else if (error.message.includes('This node was not started with replication enabled')) {
            console.log('\n💡 Los procesos MongoDB no tienen replicación habilitada.');
            console.log('   Detén todos los procesos: taskkill /F /IM mongod.exe');
            console.log('   Y ejecuta: scripts\\start-replica-set.bat');
        }
        
        process.exit(1);
    }
}

/**
 * Wait for replica set to stabilize
 */
async function waitForReplicaSet(client, timeoutMs = 60000) {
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
            
            console.log(`⏳ Waiting... Primary: ${primary ? primary.name : 'none'}, Secondaries: ${secondaries.length}`);
            
        } catch (error) {
            console.log('⏳ Replica set not ready yet...');
        }
        
        await new Promise(resolve => setTimeout(resolve, 3000));
    }
    
    throw new Error(`Replica set not ready after ${timeoutMs}ms`);
}

// Run the initialization
if (require.main === module) {
    initializeReplicaSet();
}

module.exports = { initializeReplicaSet };
