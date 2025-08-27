const mongoose = require('mongoose');

/**
 * Application model schema
 * Represents job applications submitted by professionals
 * @typedef {Object} Application
 * @property {string} professional_id - ID of the professional applying
 * @property {string} jobvacancy_id - ID of the job vacancy being applied to
 * @property {Date} date_applied - Date when application was submitted
 * @property {string} status - Application status: 'pending', 'accepted', or 'rejected'
 */
const ApplicationSchema = new mongoose.Schema({
  professional_id: String,  // ID del profesional que aplica
  jobvacancy_id: String,    // ID de la vacante a la que aplica
  date_applied: {
    type: Date,
    default: Date.now  // Fecha en que se realiza la postulación
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected'],
    default: 'pending'
  }
});

// Índice para consultas por mes por profesional
ApplicationSchema.index({ professional_id: 1, date_applied: 1 });

module.exports = mongoose.model('Application', ApplicationSchema);
