const mongoose = require('mongoose');

/**
 * Employer model schema
 * Represents companies or individuals that offer job positions
 * @typedef {Object} Employer
 * @property {string} type - Type of employer: 'Individual' or 'Company'
 * @property {string} name - Name of the employer (required)
 * @property {string} identification - Unique identification number (required)
 * @property {string} canton - Canton where employer is located (enum: PUNTARENAS, ESPARZA, MONTE_DE_ORO)
 * @property {string[]} jobs_offered - Array of job positions offered
 */
const EmployerSchema = new mongoose.Schema({
  type: { type: String, enum: ['Individual', 'Company'], required: false },
  name: { type: String, required: true, trim: true },
  identification: { type: String, required: true, unique: true, trim: true },
  canton: { type: String, enum: ['PUNTARENAS', 'ESPARZA', 'MONTE_DE_ORO'], required: false, trim: true },
  jobs_offered: [String],
});

// Índice único por identificación
EmployerSchema.index({ identification: 1 }, { unique: true });

module.exports = mongoose.model('Employer', EmployerSchema);
