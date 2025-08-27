const { AnalyticsWorkerPool } = require('./workers/analytics-worker');
const ProfessionalDistributionAnalyzer = require('./mapreduce-jobs/professional-distribution');
const SkillsGapAnalyzer = require('./mapreduce-jobs/skills-gap-analysis');
const mongoose = require('mongoose');

/**
 * Analytics Orchestrator
 * Coordinates distributed analytics processing using MapReduce and Worker Threads
 */
class AnalyticsOrchestrator {
    constructor() {
        this.workerPool = null;
        this.isInitialized = false;
    }

    /**
     * Initialize the orchestrator
     */
    async initialize(workerPoolSize = 4) {
        try {
            console.log('🚀 Initializing Analytics Orchestrator...');
            
            // Connect to MongoDB if not already connected
            if (mongoose.connection.readyState !== 1) {
                const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/professionals_inventory';
                await mongoose.connect(mongoUri);
                console.log('✅ Connected to MongoDB');
            }

            // Initialize worker pool
            this.workerPool = new AnalyticsWorkerPool(workerPoolSize);
            await this.workerPool.initialize();

            this.isInitialized = true;
            console.log('✅ Analytics Orchestrator initialized successfully');

        } catch (error) {
            console.error('❌ Failed to initialize Analytics Orchestrator:', error);
            throw error;
        }
    }

    /**
     * Run comprehensive analytics suite
     */
    async runFullAnalytics() {
        if (!this.isInitialized) {
            throw new Error('Orchestrator not initialized. Call initialize() first.');
        }

        console.log('📊 Starting Comprehensive Analytics Suite...\n');
        const startTime = Date.now();

        try {
            // Run MapReduce jobs in parallel
            const mapReducePromises = [
                this.runProfessionalDistributionAnalysis(),
                this.runSkillsGapAnalysis()
            ];

            // Run worker thread tasks in parallel
            const workerTasks = [
                { type: 'AGGREGATE_PROFESSIONALS', data: { groupBy: 'canton' } },
                { type: 'AGGREGATE_PROFESSIONALS', data: { groupBy: 'gender' } },
                { type: 'AGGREGATE_APPLICATIONS', data: { groupBy: 'status' } },
                { type: 'AGGREGATE_APPLICATIONS', data: { groupBy: 'professionalId' } }
            ];

            console.log('🔄 Running MapReduce jobs and Worker tasks in parallel...');
            
            const [mapReduceResults, workerResults] = await Promise.all([
                Promise.all(mapReducePromises),
                this.workerPool.executeParallel(workerTasks)
            ]);

            const totalTime = Date.now() - startTime;

            // Compile comprehensive report
            const report = this.compileComprehensiveReport({
                professionalDistribution: mapReduceResults[0],
                skillsGap: mapReduceResults[1],
                cantonAggregation: workerResults[0],
                genderAggregation: workerResults[1],
                statusAggregation: workerResults[2],
                applicationAggregation: workerResults[3],
                executionTime: totalTime
            });

            console.log(`\n🎉 Comprehensive Analytics completed in ${totalTime}ms`);
            return report;

        } catch (error) {
            console.error('❌ Analytics suite failed:', error);
            throw error;
        }
    }

    /**
     * Run professional distribution analysis using MapReduce
     */
    async runProfessionalDistributionAnalysis() {
        console.log('📈 Running Professional Distribution Analysis (MapReduce)...');
        const analyzer = new ProfessionalDistributionAnalyzer();
        const results = await analyzer.execute();
        analyzer.printResults(results);
        return results;
    }

    /**
     * Run skills gap analysis using MapReduce
     */
    async runSkillsGapAnalysis() {
        console.log('🎯 Running Skills Gap Analysis (MapReduce)...');
        const analyzer = new SkillsGapAnalyzer();
        const results = await analyzer.execute();
        analyzer.printResults(results);
        return results;
    }

    /**
     * Run performance comparison between single-thread and distributed processing
     */
    async runPerformanceComparison() {
        console.log('⚡ Running Performance Comparison...\n');

        // Generate test dataset
        const testDataset = Array.from({ length: 10000 }, () => Math.random() * 1000);

        // Single-threaded processing
        console.log('🔄 Running single-threaded calculation...');
        const singleThreadStart = Date.now();
        const singleThreadResult = this.calculateStatisticsSingleThread(testDataset);
        const singleThreadTime = Date.now() - singleThreadStart;

        // Multi-threaded processing
        console.log('🔄 Running multi-threaded calculation...');
        const multiThreadStart = Date.now();
        const multiThreadResult = await this.calculateStatisticsMultiThread(testDataset);
        const multiThreadTime = Date.now() - multiThreadStart;

        // Performance report
        const speedup = singleThreadTime / multiThreadTime;
        const efficiency = speedup / this.workerPool.workers.length;

        console.log('\n⚡ PERFORMANCE COMPARISON RESULTS');
        console.log('================================');
        console.log(`Dataset Size: ${testDataset.length.toLocaleString()} items`);
        console.log(`Single-threaded Time: ${singleThreadTime}ms`);
        console.log(`Multi-threaded Time: ${multiThreadTime}ms`);
        console.log(`Speedup: ${speedup.toFixed(2)}x`);
        console.log(`Efficiency: ${(efficiency * 100).toFixed(1)}%`);
        console.log(`Workers Used: ${this.workerPool.workers.length}`);

        return {
            datasetSize: testDataset.length,
            singleThreadTime,
            multiThreadTime,
            speedup,
            efficiency,
            workersUsed: this.workerPool.workers.length
        };
    }

    /**
     * Calculate statistics in single thread
     */
    calculateStatisticsSingleThread(dataset) {
        const mean = dataset.reduce((sum, val) => sum + val, 0) / dataset.length;
        
        const sorted = [...dataset].sort((a, b) => a - b);
        const mid = Math.floor(sorted.length / 2);
        const median = sorted.length % 2 === 0 
            ? (sorted[mid - 1] + sorted[mid]) / 2 
            : sorted[mid];

        const variance = dataset.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dataset.length;
        const standardDeviation = Math.sqrt(variance);

        return { mean, median, standardDeviation };
    }

    /**
     * Calculate statistics using multiple worker threads
     */
    async calculateStatisticsMultiThread(dataset) {
        const chunkSize = Math.ceil(dataset.length / this.workerPool.workers.length);
        const chunks = [];
        
        for (let i = 0; i < dataset.length; i += chunkSize) {
            chunks.push(dataset.slice(i, i + chunkSize));
        }

        const tasks = [
            { type: 'CALCULATE_STATISTICS', data: { dataset, operation: 'MEAN' } },
            { type: 'CALCULATE_STATISTICS', data: { dataset, operation: 'MEDIAN' } },
            { type: 'CALCULATE_STATISTICS', data: { dataset, operation: 'STANDARD_DEVIATION' } }
        ];

        const results = await this.workerPool.executeParallel(tasks);
        
        return {
            mean: results[0],
            median: results[1],
            standardDeviation: results[2]
        };
    }

    /**
     * Compile comprehensive analytics report
     */
    compileComprehensiveReport(data) {
        const report = {
            timestamp: new Date().toISOString(),
            executionTime: data.executionTime,
            summary: {
                totalProfessionals: data.cantonAggregation.reduce((sum, item) => sum + item.count, 0),
                totalApplications: data.statusAggregation.reduce((sum, item) => sum + item.count, 0),
                professionsAnalyzed: data.skillsGap.length,
                distributionGroups: data.professionalDistribution.length
            },
            professionalDistribution: {
                topCantons: data.cantonAggregation.slice(0, 5),
                genderDistribution: data.genderAggregation,
                detailedDistribution: data.professionalDistribution.slice(0, 10)
            },
            skillsGap: {
                criticalShortages: data.skillsGap.filter(item => item.status === 'HIGH_SHORTAGE'),
                topGaps: data.skillsGap.slice(0, 10),
                summary: {
                    totalDemand: data.skillsGap.reduce((sum, item) => sum + item.demand, 0),
                    totalSupply: data.skillsGap.reduce((sum, item) => sum + item.supply, 0)
                }
            },
            applications: {
                statusBreakdown: data.statusAggregation,
                topApplicants: data.applicationAggregation.slice(0, 10)
            },
            performance: {
                executionTimeMs: data.executionTime,
                tasksExecuted: 6, // 2 MapReduce + 4 Worker tasks
                averageTaskTime: data.executionTime / 6
            }
        };

        return report;
    }

    /**
     * Export report to JSON file
     */
    async exportReport(report, filename = null) {
        const fs = require('fs').promises;
        const path = require('path');
        
        if (!filename) {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            filename = `analytics-report-${timestamp}.json`;
        }

        const reportPath = path.join(__dirname, 'reports', filename);
        
        // Ensure reports directory exists
        const reportsDir = path.dirname(reportPath);
        await fs.mkdir(reportsDir, { recursive: true });
        
        await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
        console.log(`📄 Report exported to: ${reportPath}`);
        
        return reportPath;
    }

    /**
     * Get orchestrator status
     */
    getStatus() {
        return {
            initialized: this.isInitialized,
            mongoConnection: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
            workerPool: this.workerPool ? this.workerPool.getStatus() : null
        };
    }

    /**
     * Shutdown orchestrator
     */
    async shutdown() {
        console.log('🛑 Shutting down Analytics Orchestrator...');
        
        if (this.workerPool) {
            await this.workerPool.shutdown();
        }
        
        if (mongoose.connection.readyState === 1) {
            await mongoose.disconnect();
            console.log('✅ Disconnected from MongoDB');
        }
        
        this.isInitialized = false;
        console.log('✅ Analytics Orchestrator shutdown complete');
    }
}

module.exports = AnalyticsOrchestrator;
