const mongoose = require('mongoose');
const JobVacancy = require('../../models/JobVacancy');
const Professional = require('../../models/Professional');

/**
 * MapReduce job to analyze skills gap between job vacancies and professionals
 */
class SkillsGapAnalyzer {
    constructor() {
        this.jobVacancyCollection = 'jobvacancies';
        this.professionalCollection = 'professionals';
    }

    /**
     * Analyze demand vs supply for each profession/skill
     */
    async execute() {
        try {
            console.log('🔄 Starting Skills Gap Analysis...');
            
            // Get job demand data
            const jobDemand = await this.getJobDemand();
            
            // Get professional supply data
            const professionalSupply = await this.getProfessionalSupply();
            
            // Calculate gaps
            const skillsGap = this.calculateSkillsGap(jobDemand, professionalSupply);
            
            console.log(`✅ Skills Gap Analysis completed. Found ${skillsGap.length} profession areas.`);
            
            return skillsGap;

        } catch (error) {
            console.error('❌ Skills Gap Analysis failed:', error);
            throw error;
        }
    }

    /**
     * Get job demand using MapReduce
     */
    async getJobDemand() {
        const mapFunction = function() {
            // Only count active job vacancies
            if (this.status === 'active') {
                emit(this.requiredProfession, {
                    demandCount: 1,
                    totalSalary: this.salary || 0,
                    salaryCount: this.salary ? 1 : 0,
                    cantons: [this.canton],
                    companies: [this.employerId]
                });
            }
        };

        const reduceFunction = function(key, values) {
            let totalDemand = 0;
            let totalSalary = 0;
            let salaryCount = 0;
            let allCantons = [];
            let allCompanies = [];

            values.forEach(value => {
                totalDemand += value.demandCount;
                totalSalary += value.totalSalary;
                salaryCount += value.salaryCount;
                allCantons = allCantons.concat(value.cantons);
                allCompanies = allCompanies.concat(value.companies);
            });

            return {
                demandCount: totalDemand,
                averageSalary: salaryCount > 0 ? totalSalary / salaryCount : 0,
                totalSalary: totalSalary,
                salaryCount: salaryCount,
                uniqueCantons: [...new Set(allCantons)],
                uniqueCompanies: [...new Set(allCompanies)]
            };
        };

        const result = await JobVacancy.aggregate([
            // Only count active job vacancies
            { $match: { status: 'active' } },
            
            // Group by required profession
            {
                $group: {
                    _id: '$requiredProfession',
                    demandCount: { $sum: 1 },
                    totalSalary: { $sum: { $ifNull: ['$salary', 0] } },
                    salaryCount: { $sum: { $cond: [{ $gt: ['$salary', 0] }, 1, 0] } },
                    cantons: { $addToSet: '$canton' },
                    companies: { $addToSet: '$employerId' }
                }
            },
            
            // Calculate averages and counts
            {
                $addFields: {
                    averageSalary: {
                        $cond: [
                            { $gt: ['$salaryCount', 0] },
                            { $divide: ['$totalSalary', '$salaryCount'] },
                            0
                        ]
                    },
                    uniqueCantons: { $size: '$cantons' },
                    uniqueCompanies: { $size: '$companies' }
                }
            }
        ]);

        return result.map(item => ({
            profession: item._id,
            demand: item.demandCount,
            averageSalary: Math.round(item.averageSalary),
            cantonCount: item.uniqueCantons,
            companyCount: item.uniqueCompanies
        }));
    }

    /**
     * Get professional supply using Aggregation
     */
    async getProfessionalSupply() {
        const result = await Professional.aggregate([
            // Unwind professions array
            { $unwind: '$professions' },
            
            // Group by profession
            {
                $group: {
                    _id: '$professions',
                    supplyCount: { $sum: 1 },
                    totalAge: { $sum: { $ifNull: ['$age', 0] } },
                    ageCount: { $sum: { $cond: [{ $gt: ['$age', 0] }, 1, 0] } },
                    cantons: { $addToSet: '$canton' },
                    experienceLevels: { 
                        $push: { 
                            $ifNull: ['$resume.experienceLevel', 'unknown'] 
                        } 
                    }
                }
            },
            
            // Calculate averages
            {
                $addFields: {
                    averageAge: {
                        $cond: [
                            { $gt: ['$ageCount', 0] },
                            { $divide: ['$totalAge', '$ageCount'] },
                            0
                        ]
                    },
                    uniqueCantons: { $size: '$cantons' }
                }
            }
        ]);

        return result.map(item => ({
            profession: item._id,
            supply: item.supplyCount,
            averageAge: Math.round(item.averageAge * 100) / 100,
            cantonCount: item.uniqueCantons,
            experienceLevels: item.experienceLevels
        }));
    }

    /**
     * Calculate skills gap by comparing demand and supply
     */
    calculateSkillsGap(jobDemand, professionalSupply) {
        // Create maps for easier lookup
        const demandMap = new Map(jobDemand.map(item => [item.profession, item]));
        const supplyMap = new Map(professionalSupply.map(item => [item.profession, item]));

        // Get all unique professions
        const allProfessions = new Set([
            ...jobDemand.map(item => item.profession),
            ...professionalSupply.map(item => item.profession)
        ]);

        const skillsGap = [];

        allProfessions.forEach(profession => {
            const demand = demandMap.get(profession) || { demand: 0, averageSalary: 0, cantonCount: 0, companyCount: 0 };
            const supply = supplyMap.get(profession) || { supply: 0, averageAge: 0, cantonCount: 0, experienceLevels: [] };

            const gap = demand.demand - supply.supply;
            const gapPercentage = supply.supply > 0 ? ((gap / supply.supply) * 100) : (demand.demand > 0 ? 100 : 0);

            // Calculate experience distribution
            const experienceDistribution = this.calculateExperienceDistribution(supply.experienceLevels);

            skillsGap.push({
                profession,
                demand: demand.demand,
                supply: supply.supply,
                gap: gap,
                gapPercentage: Math.round(gapPercentage * 100) / 100,
                status: this.getGapStatus(gap, gapPercentage),
                averageSalary: demand.averageSalary,
                averageAge: supply.averageAge,
                demandCantons: demand.cantonCount,
                supplyCantons: supply.cantonCount,
                experienceDistribution
            });
        });

        // Sort by gap (highest shortage first)
        return skillsGap.sort((a, b) => b.gap - a.gap);
    }

    /**
     * Calculate experience level distribution
     */
    calculateExperienceDistribution(experienceLevels) {
        const distribution = { junior: 0, mid: 0, senior: 0, unknown: 0 };
        
        experienceLevels.forEach(level => {
            if (distribution[level] !== undefined) {
                distribution[level]++;
            } else {
                distribution.unknown++;
            }
        });

        return distribution;
    }

    /**
     * Determine gap status
     */
    getGapStatus(gap, gapPercentage) {
        if (gap > 10 || gapPercentage > 50) {
            return 'HIGH_SHORTAGE';
        } else if (gap > 5 || gapPercentage > 25) {
            return 'MODERATE_SHORTAGE';
        } else if (gap > 0) {
            return 'SLIGHT_SHORTAGE';
        } else if (gap === 0) {
            return 'BALANCED';
        } else if (gap > -5 && gapPercentage > -25) {
            return 'SLIGHT_SURPLUS';
        } else {
            return 'SURPLUS';
        }
    }

    /**
     * Print formatted results
     */
    printResults(results) {
        console.log('\n📊 SKILLS GAP ANALYSIS');
        console.log('======================');

        const summary = this.generateSummary(results);
        
        console.log(`\n📈 Summary:`);
        console.log(`   Total Professions Analyzed: ${results.length}`);
        console.log(`   Total Job Demand: ${summary.totalDemand}`);
        console.log(`   Total Professional Supply: ${summary.totalSupply}`);
        console.log(`   Overall Gap: ${summary.overallGap} (${summary.overallGapPercentage}%)`);

        console.log(`\n🚨 Critical Shortages (High Demand, Low Supply):`);
        const criticalShortages = results.filter(item => item.status === 'HIGH_SHORTAGE').slice(0, 5);
        criticalShortages.forEach((item, index) => {
            console.log(`   ${index + 1}. ${item.profession}`);
            console.log(`      Demand: ${item.demand}, Supply: ${item.supply}, Gap: ${item.gap}`);
            console.log(`      Avg Salary: $${item.averageSalary.toLocaleString()}`);
        });

        console.log(`\n📊 Top 10 Professions by Gap:`);
        results.slice(0, 10).forEach((item, index) => {
            const statusEmoji = this.getStatusEmoji(item.status);
            console.log(`   ${index + 1}. ${item.profession} ${statusEmoji}`);
            console.log(`      Demand: ${item.demand}, Supply: ${item.supply}, Gap: ${item.gap} (${item.gapPercentage}%)`);
            console.log(`      Status: ${item.status}, Avg Salary: $${item.averageSalary.toLocaleString()}`);
        });

        console.log(`\n💰 Highest Paying Shortage Areas:`);
        const highPayingShortages = results
            .filter(item => item.gap > 0 && item.averageSalary > 0)
            .sort((a, b) => b.averageSalary - a.averageSalary)
            .slice(0, 5);
        
        highPayingShortages.forEach((item, index) => {
            console.log(`   ${index + 1}. ${item.profession}: $${item.averageSalary.toLocaleString()}`);
            console.log(`      Gap: ${item.gap} positions needed`);
        });
    }

    /**
     * Generate summary statistics
     */
    generateSummary(results) {
        const totalDemand = results.reduce((sum, item) => sum + item.demand, 0);
        const totalSupply = results.reduce((sum, item) => sum + item.supply, 0);
        const overallGap = totalDemand - totalSupply;
        const overallGapPercentage = totalSupply > 0 ? Math.round(((overallGap / totalSupply) * 100) * 100) / 100 : 0;

        return {
            totalDemand,
            totalSupply,
            overallGap,
            overallGapPercentage
        };
    }

    /**
     * Get emoji for status
     */
    getStatusEmoji(status) {
        const emojis = {
            'HIGH_SHORTAGE': '🔴',
            'MODERATE_SHORTAGE': '🟡',
            'SLIGHT_SHORTAGE': '🟠',
            'BALANCED': '🟢',
            'SLIGHT_SURPLUS': '🔵',
            'SURPLUS': '🟣'
        };
        return emojis[status] || '⚪';
    }
}

module.exports = SkillsGapAnalyzer;
