const mongoose = require('mongoose');

/**
 * Job Vacancy model schema
 * Represents job positions offered by employers
 * @typedef {Object} JobVacancy
 * @property {string} title - Job position title (required)
 * @property {string} description - Job description (required)
 * @property {string} employer_id - ID of the employer offering the position (required)
 * @property {string} area - Professional area/field (must exist in Profession catalog)
 * @property {string} canton - Canton where job is located (enum: PUNTARENAS, ESPARZA, MONTE_DE_ORO)
 */
const JobVacancySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },  // Título del puesto de trabajo
  description: { type: String, required: true, trim: true },  // Descripción del puesto
  employer_id: { type: String, required: true, trim: true },  // ID del empleador que ofrece la vacante
  area: { type: String, required: true, trim: true },  // Área o profesión a la que pertenece el puesto
  canton: { type: String, enum: ['PUNTARENAS', 'ESPARZA', 'MONTE_DE_ORO'], required: false, trim: true }
});

JobVacancySchema.index({ area: 1 });
JobVacancySchema.index({ canton: 1 });

module.exports = mongoose.model('JobVacancy', JobVacancySchema);
