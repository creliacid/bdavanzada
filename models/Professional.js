const mongoose = require('mongoose');

/**
 * Professional model schema
 * Represents professionals seeking job opportunities
 * @typedef {Object} Professional
 * @property {string} name - Full name of the professional (required)
 * @property {string} identification - Unique identification number (required)
 * @property {string} canton - Canton of residence (enum: PUNTARENAS, ESPARZA, MONTE_DE_ORO)
 * @property {string[]} professions - Array of professional areas/skills
 * @property {string} gender - Gender: 'male', 'female', or 'other'
 * @property {Object} resume - Professional resume information
 * @property {string[]} resume.degrees - Academic degrees
 * @property {Object[]} resume.experience - Work experience array
 * @property {string[]} applications - Array of job vacancy IDs applied to
 */
const ProfessionalSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  identification: { type: String, required: true, unique: true, trim: true },
  canton: { type: String, enum: ['PUNTARENAS', 'ESPARZA', 'MONTE_DE_ORO'], required: false, trim: true },
  professions: [String],  // Lista de profesiones o áreas de interés
  gender: { type: String, enum: ['male', 'female', 'other'], required: false },
  resume: {
    degrees: [String],  // Lista de títulos académicos
    experience: [
      {
        company: String,  // Nombre de la empresa
        position: String,  // Puesto ocupado
        years: Number      // Años de experiencia
      }
    ]
  },
  applications: [String]  // Lista de IDs de las vacantes a las que ha aplicado
});

// Índice único por cédula/identificación
ProfessionalSchema.index({ identification: 1 }, { unique: true });

module.exports = mongoose.model('Professional', ProfessionalSchema);
