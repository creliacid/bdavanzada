const Employer = require('../models/Employer');
const Professional = require('../models/Professional');
const JobVacancy = require('../models/JobVacancy');
const Application = require('../models/Application');
const Profession = require('../models/Profession');

/**
 * GraphQL resolvers for the Professionals Inventory API
 * Contains all query and mutation resolvers for managing employers, professionals,
 * job vacancies, applications, and profession catalog
 */
const resolvers = {
  Query: {
    /**
     * Get all employers from the database
     * @returns {Promise<Employer[]>} Array of all employers
     */
    getEmployers: async () => await Employer.find(),

    /**
     * Get a specific professional by their MongoDB ID
     * @param {Object} _ - Parent object (unused)
     * @param {Object} args - Query arguments
     * @param {string} args.id - Professional's MongoDB ID
     * @returns {Promise<Professional>} Professional object or null
     */
    getProfessional: async (_, { id }) => await Professional.findById(id),

    /**
     * Get a professional by their identification number (cedula)
     * @param {Object} _ - Parent object (unused)
     * @param {Object} args - Query arguments
     * @param {string} args.identification - Professional's identification number
     * @returns {Promise<Professional>} Professional object or null
     */
    getProfessionalByIdentification: async (_, { identification }) => {
      return await Professional.findOne({ identification });
    },

    // Consulta para obtener todas las vacantes
    getVacancies: async () => await JobVacancy.find(),

    // Consulta para obtener todos los profesionales que se han postulado en una área específica
    getProfessionalsByArea: async (_, { area }) => await Professional.find({ professions: area }),

    // Consulta para obtener el conteo y porcentaje de profesionales registrados por área
    getProfessionalsCountByArea: async () => {
      const professionals = await Professional.find();
      const areaCount = {};
      professionals.forEach(professional => {
        professional.professions.forEach(profession => {
          if (areaCount[profession]) {
            areaCount[profession]++;
          } else {
            areaCount[profession] = 1;
          }
        });
      });

      const total = professionals.length;
      const areaPercentage = Object.keys(areaCount).map(area => ({
        area,
        count: areaCount[area],
        percentage: (areaCount[area] / total) * 100
      }));

      return areaPercentage;
    },

    // Consulta para obtener el conteo de profesionales por género
    getProfessionalsCountByGender: async () => {
      const maleCount = await Professional.countDocuments({ gender: 'male' });
      const femaleCount = await Professional.countDocuments({ gender: 'female' });
      const otherCount = await Professional.countDocuments({ gender: 'other' });

      return {
        male: maleCount,
        female: femaleCount,
        other: otherCount,
        total: maleCount + femaleCount + otherCount
      };
    },

    // Nuevos filtros por cantón
    getEmployersByCanton: async (_, { canton }) => await Employer.find({ canton }),
    getProfessionalsByCanton: async (_, { canton }) => await Professional.find({ canton }),
    getVacanciesByCanton: async (_, { canton }) => await JobVacancy.find({ canton }),

    // Catálogo de profesiones
    getProfessions: async () => await Profession.find(),

    // Postulantes reales por área (según Applications)
    getApplicantsByArea: async (_, { area }) => {
      const vacancies = await JobVacancy.find({ area });
      const vacancyIds = vacancies.map(v => String(v._id));
      if (vacancyIds.length === 0) return [];

      const applications = await Application.find({ jobvacancy_id: { $in: vacancyIds } });
      const professionalIds = [...new Set(applications.map(a => a.professional_id))];
      if (professionalIds.length === 0) return [];

      // Buscar profesionales por _id con los ids de string
      return await Professional.find({ _id: { $in: professionalIds } });
    },
  },

  Mutation: {
    // Mutación para crear un nuevo empleador
    createEmployer: async (_, { employerInput }) => {
      const employer = new Employer(employerInput);
      await employer.save();
      return employer;
    },

    // Mutación para crear un nuevo profesional (validar catálogo)
    createProfessional: async (_, { professionalInput }) => {
      const { professions = [] } = professionalInput || {};
      if (professions.length) {
        const existing = await Profession.find({ name: { $in: professions } });
        const existingNames = new Set(existing.map(p => p.name));
        const missing = professions.filter(n => !existingNames.has(n));
        if (missing.length) {
          throw new Error(`Profesiones no registradas en el catálogo: ${missing.join(', ')}`);
        }
      }
      const professional = new Professional(professionalInput);
      await professional.save();
      return professional;
    },

    // Mutación para crear una nueva vacante (validar área en catálogo y employer existente)
    createJobVacancy: async (_, { jobVacancyInput }) => {
      const { area, employer_id } = jobVacancyInput || {};
      if (area) {
        const exists = await Profession.findOne({ name: area });
        if (!exists) {
          throw new Error(`El área '${area}' no existe en el catálogo de profesiones`);
        }
      }
      if (!employer_id) {
        throw new Error('employer_id es requerido');
      }
      const employerExists = await Employer.findById(employer_id);
      if (!employerExists) {
        throw new Error(`El employer_id '${employer_id}' no existe`);
      }
      const jobVacancy = new JobVacancy(jobVacancyInput);
      await jobVacancy.save();
      return jobVacancy;
    },

    // Mutación para registrar una postulación a una vacante (validar referencias y límite mensual)
    createApplication: async (_, { applicationInput }) => {
      const { professional_id, jobvacancy_id, status } = applicationInput || {};

      if (!professional_id) throw new Error('professional_id es requerido');
      if (!jobvacancy_id) throw new Error('jobvacancy_id es requerido');

      const [profExists, vacancyExists] = await Promise.all([
        Professional.findById(professional_id),
        JobVacancy.findById(jobvacancy_id),
      ]);
      if (!profExists) throw new Error(`El professional_id '${professional_id}' no existe`);
      if (!vacancyExists) throw new Error(`El jobvacancy_id '${jobvacancy_id}' no existe`);

      // Limitar a 3 postulaciones por mes por profesional
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

      const countThisMonth = await Application.countDocuments({
        professional_id,
        date_applied: { $gte: startOfMonth, $lte: endOfMonth }
      });

      if (countThisMonth >= 3) {
        throw new Error('El profesional ya alcanzó el límite de 3 postulaciones en el mes actual');
      }

      const application = new Application({
        ...applicationInput,
        status: status || 'pending',
        date_applied: new Date(),
      });
      await application.save();
      return application;
    },

    // Cargas masivas
    bulkCreateEmployers: async (_, { inputs }) => {
      const docs = inputs || [];
      const result = await Employer.insertMany(docs, { ordered: false }).catch(() => null);
      // Devolver lo insertado o lo que coincide por identificaciones
      const ids = docs.map(d => d.identification).filter(Boolean);
      return await Employer.find({ identification: { $in: ids } });
    },
    bulkCreateProfessionals: async (_, { inputs }) => {
      // Validar catálogo en cada uno
      for (const p of inputs || []) {
        if (p.professions && p.professions.length) {
          const existing = await Profession.find({ name: { $in: p.professions } });
          const existingNames = new Set(existing.map(e => e.name));
          const missing = p.professions.filter(n => !existingNames.has(n));
          if (missing.length) {
            throw new Error(`Profesiones no registradas en el catálogo: ${missing.join(', ')}`);
          }
        }
      }
      const docs = inputs || [];
      const result = await Professional.insertMany(docs, { ordered: false }).catch(() => null);
      const ids = docs.map(d => d.identification).filter(Boolean);
      return await Professional.find({ identification: { $in: ids } });
    },
    bulkCreateJobVacancies: async (_, { inputs }) => {
      // Validar catálogo para cada área
      for (const j of inputs || []) {
        if (j.area) {
          const exists = await Profession.findOne({ name: j.area });
          if (!exists) {
            throw new Error(`El área '${j.area}' no existe en el catálogo de profesiones`);
          }
        }
      }
      const docs = inputs || [];
      const result = await JobVacancy.insertMany(docs, { ordered: false }).catch(() => null);
      // Devolver por título + employer_id como aproximación
      const titles = docs.map(d => d.title).filter(Boolean);
      return await JobVacancy.find({ title: { $in: titles } });
    },

    // Catálogo de profesiones
    createProfession: async (_, { name }) => {
      const profession = new Profession({ name });
      await profession.save();
      return profession;
    },
    bulkCreateProfessions: async (_, { names }) => {
      const docs = names.map((n) => ({ name: n }));
      const result = await Profession.insertMany(docs, { ordered: false }).catch(() => null);
      // Retornar todas las profesiones existentes tras inserción
      return await Profession.find({ name: { $in: names } });
    }
  }
}

module.exports = resolvers;
