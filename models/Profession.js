const mongoose = require('mongoose');

/**
 * Profession model schema
 * Represents the catalog of valid professional areas/fields
 * @typedef {Object} Profession
 * @property {string} name - Name of the profession (required, unique)
 */
const ProfessionSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true }
});

// Índice único para evitar duplicados de profesiones
ProfessionSchema.index({ name: 1 }, { unique: true });

module.exports = mongoose.model('Profession', ProfessionSchema);
