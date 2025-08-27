const mongoose = require('mongoose');
const Professional = require('../../models/Professional');

/**
 * MapReduce job to analyze professional distribution
 * across areas and cantons
 */
class ProfessionalDistributionAnalyzer {
    constructor() {
        this.collectionName = 'professionals';
    }

    /**
     * Map function for professional distribution analysis
     */
    getMapFunction() {
        return function() {
            // Emit for each profession of this professional
            this.professions.forEach(profession => {
                emit(
                    { 
                        area: profession, 
                        canton: this.canton, 
                        gender: this.gender 
                    },
                    { 
                        count: 1, 
                        professionals: [this._id.toString()],
                        avgAge: this.age || 0,
                        totalAge: this.age || 0
                    }
                );
            });
        };
    }

    /**
     * Reduce function for professional distribution analysis
     */
    getReduceFunction() {
        return function(key, values) {
            let totalCount = 0;
            let allProfessionals = [];
            let totalAge = 0;
            let validAges = 0;
            
            values.forEach(value => {
                totalCount += value.count;
                allProfessionals = allProfessionals.concat(value.professionals);
                if (value.totalAge > 0) {
                    totalAge += value.totalAge;
                    validAges += value.count;
                }
            });
            
            return {
                count: totalCount,
                professionals: allProfessionals,
                avgAge: validAges > 0 ? totalAge / validAges : 0,
                totalAge: totalAge
            };
        };
    }

    /**
     * Execute the MapReduce job
     */
    async execute() {
        try {
            console.log('🔄 Starting Professional Distribution Analysis...');
            
            // Use MongoDB aggregation instead of mapReduce (deprecated in newer versions)
            const result = await Professional.aggregate([
                // Unwind professions array to create separate documents for each profession
                { $unwind: '$professions' },
                
                // Group by profession, canton, and gender
                {
                    $group: {
                        _id: {
                            area: '$professions',
                            canton: '$canton',
                            gender: '$gender'
                        },
                        count: { $sum: 1 },
                        professionals: { $push: '$_id' },
                        totalAge: { $sum: { $ifNull: ['$age', 0] } },
                        validAges: { $sum: { $cond: [{ $gt: ['$age', 0] }, 1, 0] } }
                    }
                },
                
                // Calculate average age
                {
                    $addFields: {
                        avgAge: {
                            $cond: [
                                { $gt: ['$validAges', 0] },
                                { $divide: ['$totalAge', '$validAges'] },
                                0
                            ]
                        }
                    }
                },
                
                // Sort by count descending
                { $sort: { count: -1 } }
            ]);

            console.log(`✅ Analysis completed. Found ${result.length} distribution groups.`);
            
            // Process and format results
            const formattedResults = result.map(item => ({
                area: item._id.area,
                canton: item._id.canton,
                gender: item._id.gender,
                professionalCount: item.count,
                averageAge: Math.round(item.avgAge * 100) / 100,
                professionalIds: item.professionals
            }));

            // Sort by count descending
            formattedResults.sort((a, b) => b.professionalCount - a.professionalCount);

            return formattedResults;

        } catch (error) {
            console.error('❌ MapReduce failed:', error);
            throw error;
        }
    }

    /**
     * Generate summary statistics
     */
    generateSummary(results) {
        const summary = {
            totalGroups: results.length,
            totalProfessionals: results.reduce((sum, group) => sum + group.professionalCount, 0),
            topAreas: {},
            topCantons: {},
            genderDistribution: { male: 0, female: 0, other: 0 }
        };

        results.forEach(group => {
            // Count by area
            if (!summary.topAreas[group.area]) {
                summary.topAreas[group.area] = 0;
            }
            summary.topAreas[group.area] += group.professionalCount;

            // Count by canton
            if (!summary.topCantons[group.canton]) {
                summary.topCantons[group.canton] = 0;
            }
            summary.topCantons[group.canton] += group.professionalCount;

            // Count by gender
            const gender = group.gender.toLowerCase();
            if (summary.genderDistribution[gender] !== undefined) {
                summary.genderDistribution[gender] += group.professionalCount;
            } else {
                summary.genderDistribution.other += group.professionalCount;
            }
        });

        return summary;
    }

    /**
     * Print formatted results
     */
    printResults(results) {
        console.log('\n📊 PROFESSIONAL DISTRIBUTION ANALYSIS');
        console.log('=====================================');

        const summary = this.generateSummary(results);
        
        console.log(`\n📈 Summary:`);
        console.log(`   Total Groups: ${summary.totalGroups}`);
        console.log(`   Total Professionals: ${summary.totalProfessionals}`);
        
        console.log(`\n👥 Gender Distribution:`);
        Object.entries(summary.genderDistribution).forEach(([gender, count]) => {
            const percentage = ((count / summary.totalProfessionals) * 100).toFixed(1);
            console.log(`   ${gender}: ${count} (${percentage}%)`);
        });

        console.log(`\n🏆 Top 5 Areas by Professional Count:`);
        Object.entries(summary.topAreas)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5)
            .forEach(([area, count], index) => {
                console.log(`   ${index + 1}. ${area}: ${count} professionals`);
            });

        console.log(`\n🌍 Top 5 Cantons by Professional Count:`);
        Object.entries(summary.topCantons)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5)
            .forEach(([canton, count], index) => {
                console.log(`   ${index + 1}. ${canton}: ${count} professionals`);
            });

        console.log(`\n📋 Detailed Results (Top 10):`);
        results.slice(0, 10).forEach((group, index) => {
            console.log(`   ${index + 1}. ${group.area} in ${group.canton} (${group.gender})`);
            console.log(`      Count: ${group.professionalCount}, Avg Age: ${group.averageAge}`);
        });

        if (results.length > 10) {
            console.log(`   ... and ${results.length - 10} more groups`);
        }
    }
}

module.exports = ProfessionalDistributionAnalyzer;
