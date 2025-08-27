#!/usr/bin/env node

/**
 * Analytics PoC Runner
 * Main executable script to demonstrate distributed processing capabilities
 */

require('dotenv').config();
const AnalyticsOrchestrator = require('./analytics/analytics-orchestrator');

class AnalyticsPoCRunner {
    constructor() {
        this.orchestrator = new AnalyticsOrchestrator();
    }

    /**
     * Display help information
     */
    showHelp() {
        console.log(`
🔬 Analytics PoC Runner
======================

Usage: node run-analytics-poc.js [command] [options]

Commands:
  full              Run complete analytics suite (MapReduce + Workers)
  distribution      Run professional distribution analysis only
  skills-gap        Run skills gap analysis only
  performance       Run performance comparison test
  status            Show orchestrator status
  help              Show this help message

Options:
  --workers <n>     Number of worker threads (default: 4)
  --export          Export results to JSON file
  --verbose         Enable verbose logging

Examples:
  node run-analytics-poc.js full --workers 6 --export
  node run-analytics-poc.js performance --verbose
  node run-analytics-poc.js distribution
        `);
    }

    /**
     * Parse command line arguments
     */
    parseArgs() {
        const args = process.argv.slice(2);
        const config = {
            command: args[0] || 'help',
            workers: 4,
            export: false,
            verbose: false
        };

        for (let i = 1; i < args.length; i++) {
            switch (args[i]) {
                case '--workers':
                    config.workers = parseInt(args[i + 1]) || 4;
                    i++; // Skip next argument
                    break;
                case '--export':
                    config.export = true;
                    break;
                case '--verbose':
                    config.verbose = true;
                    break;
            }
        }

        return config;
    }

    /**
     * Run the specified command
     */
    async run() {
        const config = this.parseArgs();

        if (config.verbose) {
            console.log('🔧 Configuration:', config);
        }

        try {
            switch (config.command) {
                case 'full':
                    await this.runFullAnalytics(config);
                    break;
                case 'distribution':
                    await this.runDistributionAnalysis(config);
                    break;
                case 'skills-gap':
                    await this.runSkillsGapAnalysis(config);
                    break;
                case 'performance':
                    await this.runPerformanceTest(config);
                    break;
                case 'status':
                    await this.showStatus(config);
                    break;
                case 'help':
                default:
                    this.showHelp();
                    return;
            }

        } catch (error) {
            console.error('❌ Execution failed:', error.message);
            if (config.verbose) {
                console.error('Stack trace:', error.stack);
            }
            process.exit(1);
        } finally {
            await this.cleanup();
        }
    }

    /**
     * Run full analytics suite
     */
    async runFullAnalytics(config) {
        console.log('🚀 Starting Full Analytics Suite...\n');
        
        await this.orchestrator.initialize(config.workers);
        const report = await this.orchestrator.runFullAnalytics();
        
        if (config.export) {
            await this.orchestrator.exportReport(report);
        }

        this.printSummary(report);
    }

    /**
     * Run distribution analysis only
     */
    async runDistributionAnalysis(config) {
        console.log('📈 Starting Professional Distribution Analysis...\n');
        
        await this.orchestrator.initialize(config.workers);
        const results = await this.orchestrator.runProfessionalDistributionAnalysis();
        
        if (config.export) {
            const report = { 
                timestamp: new Date().toISOString(),
                type: 'distribution_analysis',
                results 
            };
            await this.orchestrator.exportReport(report, 'distribution-analysis.json');
        }
    }

    /**
     * Run skills gap analysis only
     */
    async runSkillsGapAnalysis(config) {
        console.log('🎯 Starting Skills Gap Analysis...\n');
        
        await this.orchestrator.initialize(config.workers);
        const results = await this.orchestrator.runSkillsGapAnalysis();
        
        if (config.export) {
            const report = { 
                timestamp: new Date().toISOString(),
                type: 'skills_gap_analysis',
                results 
            };
            await this.orchestrator.exportReport(report, 'skills-gap-analysis.json');
        }
    }

    /**
     * Run performance comparison test
     */
    async runPerformanceTest(config) {
        console.log('⚡ Starting Performance Comparison Test...\n');
        
        await this.orchestrator.initialize(config.workers);
        const results = await this.orchestrator.runPerformanceComparison();
        
        if (config.export) {
            const report = { 
                timestamp: new Date().toISOString(),
                type: 'performance_test',
                results 
            };
            await this.orchestrator.exportReport(report, 'performance-test.json');
        }
    }

    /**
     * Show orchestrator status
     */
    async showStatus(config) {
        console.log('📊 Orchestrator Status\n');
        
        if (this.orchestrator.isInitialized) {
            const status = this.orchestrator.getStatus();
            console.log('Status:', JSON.stringify(status, null, 2));
        } else {
            await this.orchestrator.initialize(config.workers);
            const status = this.orchestrator.getStatus();
            console.log('Status:', JSON.stringify(status, null, 2));
        }
    }

    /**
     * Print execution summary
     */
    printSummary(report) {
        console.log('\n📋 EXECUTION SUMMARY');
        console.log('===================');
        console.log(`⏱️  Total Execution Time: ${report.executionTime}ms`);
        console.log(`👥 Total Professionals: ${report.summary.totalProfessionals.toLocaleString()}`);
        console.log(`📄 Total Applications: ${report.summary.totalApplications.toLocaleString()}`);
        console.log(`🎯 Professions Analyzed: ${report.summary.professionsAnalyzed}`);
        console.log(`📊 Distribution Groups: ${report.summary.distributionGroups}`);
        
        console.log(`\n🔴 Critical Skill Shortages: ${report.skillsGap.criticalShortages.length}`);
        if (report.skillsGap.criticalShortages.length > 0) {
            report.skillsGap.criticalShortages.slice(0, 3).forEach((shortage, index) => {
                console.log(`   ${index + 1}. ${shortage.profession} (Gap: ${shortage.gap})`);
            });
        }

        console.log(`\n🏆 Top Cantons by Professional Count:`);
        report.professionalDistribution.topCantons.slice(0, 3).forEach((canton, index) => {
            console.log(`   ${index + 1}. ${canton._id}: ${canton.count} professionals`);
        });

        console.log(`\n⚡ Performance:`);
        console.log(`   Tasks Executed: ${report.performance.tasksExecuted}`);
        console.log(`   Average Task Time: ${Math.round(report.performance.averageTaskTime)}ms`);
    }

    /**
     * Cleanup resources
     */
    async cleanup() {
        if (this.orchestrator.isInitialized) {
            await this.orchestrator.shutdown();
        }
    }
}

// Handle process termination gracefully
process.on('SIGINT', async () => {
    console.log('\n🛑 Received SIGINT, shutting down gracefully...');
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Received SIGTERM, shutting down gracefully...');
    process.exit(0);
});

// Run the application
if (require.main === module) {
    const runner = new AnalyticsPoCRunner();
    runner.run().catch(error => {
        console.error('❌ Fatal error:', error);
        process.exit(1);
    });
}

module.exports = AnalyticsPoCRunner;
