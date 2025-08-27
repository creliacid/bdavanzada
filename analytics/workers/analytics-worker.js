const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const mongoose = require('mongoose');

/**
 * Analytics Worker Thread
 * Handles heavy computational tasks for analytics processing
 */

/**
 * Worker Pool Manager
 */
class AnalyticsWorkerPool {
    constructor(poolSize = 4) {
        this.poolSize = poolSize;
        this.workers = [];
        this.taskQueue = [];
        this.activeWorkers = 0;
    }

    /**
     * Initialize worker pool
     */
    async initialize() {
        console.log(`🔧 Initializing worker pool with ${this.poolSize} workers...`);
        
        for (let i = 0; i < this.poolSize; i++) {
            const worker = new Worker(__filename, {
                workerData: { workerId: i }
            });
            
            worker.on('message', (result) => {
                this.handleWorkerMessage(worker, result);
            });
            
            worker.on('error', (error) => {
                console.error(`❌ Worker ${i} error:`, error);
                this.activeWorkers--;
            });
            
            worker.on('exit', (code) => {
                if (code !== 0) {
                    console.error(`❌ Worker ${i} stopped with exit code ${code}`);
                }
                this.activeWorkers--;
            });
            
            this.workers.push({
                worker,
                id: i,
                busy: false,
                currentTask: null
            });
        }
        
        console.log(`✅ Worker pool initialized with ${this.workers.length} workers`);
    }

    /**
     * Execute task using available worker
     */
    async executeTask(taskType, taskData) {
        return new Promise((resolve, reject) => {
            const task = {
                id: Date.now() + Math.random(),
                type: taskType,
                data: taskData,
                resolve,
                reject,
                startTime: Date.now()
            };

            const availableWorker = this.workers.find(w => !w.busy);
            
            if (availableWorker) {
                this.assignTaskToWorker(availableWorker, task);
            } else {
                console.log(`⏳ All workers busy, queuing task ${task.id}`);
                this.taskQueue.push(task);
            }
        });
    }

    /**
     * Assign task to specific worker
     */
    assignTaskToWorker(workerInfo, task) {
        workerInfo.busy = true;
        workerInfo.currentTask = task;
        this.activeWorkers++;
        
        console.log(`🚀 Assigning task ${task.id} (${task.type}) to worker ${workerInfo.id}`);
        
        workerInfo.worker.postMessage({
            taskId: task.id,
            type: task.type,
            data: task.data
        });
    }

    /**
     * Handle worker message/result
     */
    handleWorkerMessage(worker, message) {
        const workerInfo = this.workers.find(w => w.worker === worker);
        
        if (!workerInfo) {
            console.error('❌ Received message from unknown worker');
            return;
        }

        const task = workerInfo.currentTask;
        
        if (!task) {
            console.error('❌ Received message but no current task');
            return;
        }

        const executionTime = Date.now() - task.startTime;
        console.log(`✅ Task ${task.id} completed by worker ${workerInfo.id} in ${executionTime}ms`);

        // Free up the worker
        workerInfo.busy = false;
        workerInfo.currentTask = null;
        this.activeWorkers--;

        // Resolve the task
        if (message.error) {
            task.reject(new Error(message.error));
        } else {
            task.resolve(message.result);
        }

        // Process next task in queue
        if (this.taskQueue.length > 0) {
            const nextTask = this.taskQueue.shift();
            this.assignTaskToWorker(workerInfo, nextTask);
        }
    }

    /**
     * Execute multiple tasks in parallel
     */
    async executeParallel(tasks) {
        console.log(`🔄 Executing ${tasks.length} tasks in parallel...`);
        const startTime = Date.now();
        
        const promises = tasks.map(task => 
            this.executeTask(task.type, task.data)
        );
        
        const results = await Promise.all(promises);
        const totalTime = Date.now() - startTime;
        
        console.log(`✅ All ${tasks.length} tasks completed in ${totalTime}ms`);
        return results;
    }

    /**
     * Get worker pool status
     */
    getStatus() {
        return {
            totalWorkers: this.workers.length,
            activeWorkers: this.activeWorkers,
            queuedTasks: this.taskQueue.length,
            workers: this.workers.map(w => ({
                id: w.id,
                busy: w.busy,
                currentTask: w.currentTask ? w.currentTask.type : null
            }))
        };
    }

    /**
     * Shutdown worker pool gracefully
     */
    async shutdown() {
        console.log('🛑 Shutting down worker pool...');
        
        const shutdownPromises = this.workers.map(workerInfo => {
            return new Promise((resolve) => {
                // Set up exit handler
                workerInfo.worker.once('exit', (code) => {
                    if (code === 0) {
                        console.log(`✅ Worker ${workerInfo.id} shutdown gracefully`);
                    }
                    resolve();
                });
                
                // Send shutdown signal to worker
                workerInfo.worker.postMessage({ type: 'SHUTDOWN' });
                
                // Force terminate after timeout if worker doesn't respond
                setTimeout(() => {
                    if (!workerInfo.worker.killed) {
                        console.log(`⚠️ Force terminating worker ${workerInfo.id}`);
                        workerInfo.worker.terminate();
                    }
                }, 5000);
            });
        });
        
        await Promise.all(shutdownPromises);
        console.log('✅ Worker pool shutdown complete');
    }
}

/**
 * Worker thread execution function
 */
async function runWorker() {
    const { workerId } = workerData;
    console.log(`👷 Worker ${workerId} started`);

    // Connect to MongoDB in worker thread
    await connectToDatabase();

    parentPort.on('message', async (message) => {
        const { taskId, type, data } = message;
        
        // Handle shutdown signal
        if (type === 'SHUTDOWN') {
            console.log(`👷 Worker ${workerId} received shutdown signal`);
            try {
                // Close MongoDB connection gracefully
                if (mongoose.connection.readyState === 1) {
                    await mongoose.connection.close();
                    console.log(`✅ Worker ${workerId} closed MongoDB connection`);
                }
                process.exit(0);
            } catch (error) {
                console.error(`❌ Worker ${workerId} shutdown error:`, error.message);
                process.exit(1);
            }
            return;
        }
        
        try {
            console.log(`👷 Worker ${workerId} processing task ${taskId} (${type})`);
            
            let result;
            
            switch (type) {
                case 'AGGREGATE_PROFESSIONALS':
                    result = await aggregateProfessionals(data);
                    break;
                    
                case 'AGGREGATE_APPLICATIONS':
                    result = await aggregateApplications(data);
                    break;
                    
                case 'CALCULATE_STATISTICS':
                    result = await calculateStatistics(data);
                    break;
                    
                case 'PROCESS_LARGE_DATASET':
                    result = await processLargeDataset(data);
                    break;
                    
                default:
                    throw new Error(`Unknown task type: ${type}`);
            }
            
            parentPort.postMessage({ taskId, result });
            
        } catch (error) {
            console.error(`❌ Worker ${workerId} task ${taskId} failed:`, error.message);
            parentPort.postMessage({ taskId, error: error.message });
        }
    });
}

/**
 * Connect to MongoDB from worker thread
 */
async function connectToDatabase() {
    try {
        const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/professionals_inventory';
        await mongoose.connect(mongoUri);
        console.log(`✅ Worker connected to MongoDB`);
    } catch (error) {
        console.error('❌ Worker MongoDB connection failed:', error);
        throw error;
    }
}

/**
 * Aggregate professionals data
 */
async function aggregateProfessionals(data) {
    const Professional = require('../../models/Professional');
    const { filters = {}, groupBy = 'canton' } = data;
    
    const pipeline = [];
    
    // Add match stage if filters provided
    if (Object.keys(filters).length > 0) {
        pipeline.push({ $match: filters });
    }
    
    // Group by specified field
    pipeline.push({
        $group: {
            _id: `$${groupBy}`,
            count: { $sum: 1 },
            avgAge: { $avg: '$age' },
            professions: { $push: '$professions' }
        }
    });
    
    // Sort by count
    pipeline.push({ $sort: { count: -1 } });
    
    const result = await Professional.aggregate(pipeline);
    return result;
}

/**
 * Aggregate applications data
 */
async function aggregateApplications(data) {
    const Application = require('../../models/Application');
    const { dateRange, groupBy = 'status' } = data;
    
    const pipeline = [];
    
    // Add date range filter if provided
    if (dateRange) {
        pipeline.push({
            $match: {
                applicationDate: {
                    $gte: new Date(dateRange.start),
                    $lte: new Date(dateRange.end)
                }
            }
        });
    }
    
    // Group by specified field
    pipeline.push({
        $group: {
            _id: `$${groupBy}`,
            count: { $sum: 1 },
            applications: { $push: '$_id' }
        }
    });
    
    pipeline.push({ $sort: { count: -1 } });
    
    const result = await Application.aggregate(pipeline);
    return result;
}

/**
 * Calculate complex statistics
 */
async function calculateStatistics(data) {
    const { dataset, operation } = data;
    
    let result;
    
    switch (operation) {
        case 'MEAN':
            result = dataset.reduce((sum, val) => sum + val, 0) / dataset.length;
            break;
            
        case 'MEDIAN':
            const sorted = [...dataset].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            result = sorted.length % 2 === 0 
                ? (sorted[mid - 1] + sorted[mid]) / 2 
                : sorted[mid];
            break;
            
        case 'STANDARD_DEVIATION':
            const mean = dataset.reduce((sum, val) => sum + val, 0) / dataset.length;
            const variance = dataset.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dataset.length;
            result = Math.sqrt(variance);
            break;
            
        case 'PERCENTILES':
            const sortedData = [...dataset].sort((a, b) => a - b);
            result = {
                p25: getPercentile(sortedData, 25),
                p50: getPercentile(sortedData, 50),
                p75: getPercentile(sortedData, 75),
                p90: getPercentile(sortedData, 90),
                p95: getPercentile(sortedData, 95)
            };
            break;
            
        default:
            throw new Error(`Unknown statistical operation: ${operation}`);
    }
    
    return result;
}

/**
 * Process large dataset with heavy computation
 */
async function processLargeDataset(data) {
    const { dataset, chunkSize = 1000 } = data;
    const results = [];
    
    // Process in chunks to avoid memory issues
    for (let i = 0; i < dataset.length; i += chunkSize) {
        const chunk = dataset.slice(i, i + chunkSize);
        
        // Simulate heavy computation
        const processedChunk = chunk.map(item => {
            // Complex calculation simulation
            let result = item;
            for (let j = 0; j < 1000; j++) {
                result = Math.sin(result) * Math.cos(result) + Math.sqrt(Math.abs(result));
            }
            return result;
        });
        
        results.push(...processedChunk);
        
        // Allow other tasks to run
        await new Promise(resolve => setImmediate(resolve));
    }
    
    return results;
}

/**
 * Calculate percentile value
 */
function getPercentile(sortedArray, percentile) {
    const index = (percentile / 100) * (sortedArray.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index % 1;
    
    if (upper >= sortedArray.length) return sortedArray[sortedArray.length - 1];
    
    return sortedArray[lower] * (1 - weight) + sortedArray[upper] * weight;
}

// Export and worker thread handling
if (isMainThread) {
    // This file is being imported, not run as a worker
    module.exports = { AnalyticsWorkerPool };
} else {
    // This is running in a worker thread
    runWorker();
}
