/**
 * Seed data script for Professionals Inventory API
 * Creates sample data for testing all reports and functionality
 * Run with: node seed-data.js
 */

const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const Employer = require('./models/Employer');
const Professional = require('./models/Professional');
const JobVacancy = require('./models/JobVacancy');
const Application = require('./models/Application');
const Profession = require('./models/Profession');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/professionalsDB';

/**
 * Connect to MongoDB
 */
async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

/**
 * Clear existing data
 */
async function clearData() {
  try {
    await Promise.all([
      Employer.deleteMany({}),
      Professional.deleteMany({}),
      JobVacancy.deleteMany({}),
      Application.deleteMany({}),
      Profession.deleteMany({})
    ]);
    console.log('🧹 Cleared existing data');
  } catch (error) {
    console.error('❌ Error clearing data:', error);
  }
}

/**
 * Create profession catalog
 */
async function createProfessions() {
  const professions = [
    'Ingeniería de Software',
    'Medicina',
    'Derecho',
    'Administración de Empresas',
    'Psicología',
    'Contabilidad',
    'Enfermería',
    'Arquitectura',
    'Marketing Digital',
    'Recursos Humanos'
  ];

  try {
    const createdProfessions = await Profession.insertMany(
      professions.map(name => ({ name }))
    );
    console.log(`✅ Created ${createdProfessions.length} professions`);
    return createdProfessions;
  } catch (error) {
    console.error('❌ Error creating professions:', error);
    return [];
  }
}

/**
 * Create sample employers
 */
async function createEmployers() {
  const employers = [
    {
      type: 'Company',
      name: 'TechCorp Costa Rica',
      identification: '3-101-123456',
      canton: 'PUNTARENAS',
      jobs_offered: ['Desarrollador Senior', 'Analista de Sistemas', 'Project Manager']
    },
    {
      type: 'Company',
      name: 'Hospital Nacional',
      identification: '3-101-789012',
      canton: 'ESPARZA',
      jobs_offered: ['Médico General', 'Enfermero', 'Administrador']
    },
    {
      type: 'Individual',
      name: 'Bufete Legal Pérez',
      identification: '1-234-567890',
      canton: 'MONTE_DE_ORO',
      jobs_offered: ['Abogado Junior', 'Asistente Legal']
    },
    {
      type: 'Company',
      name: 'Constructora del Pacífico',
      identification: '3-101-345678',
      canton: 'PUNTARENAS',
      jobs_offered: ['Arquitecto', 'Ingeniero Civil', 'Supervisor de Obra']
    },
    {
      type: 'Company',
      name: 'Agencia Marketing Plus',
      identification: '3-101-901234',
      canton: 'ESPARZA',
      jobs_offered: ['Especialista en Marketing Digital', 'Community Manager', 'Diseñador Gráfico']
    }
  ];

  try {
    const createdEmployers = await Employer.insertMany(employers);
    console.log(`✅ Created ${createdEmployers.length} employers`);
    return createdEmployers;
  } catch (error) {
    console.error('❌ Error creating employers:', error);
    return [];
  }
}

/**
 * Create sample professionals
 */
async function createProfessionals() {
  const professionals = [
    {
      name: 'María González',
      identification: '1-1234-5678',
      canton: 'PUNTARENAS',
      professions: ['Ingeniería de Software'],
      gender: 'female',
      resume: {
        degrees: ['Bachillerato en Ingeniería de Software', 'Maestría en Ciencias de la Computación'],
        experience: [
          { company: 'TechStart', position: 'Desarrolladora Junior', years: 2 },
          { company: 'SoftwareCorp', position: 'Desarrolladora Senior', years: 3 }
        ]
      },
      applications: []
    },
    {
      name: 'Carlos Rodríguez',
      identification: '2-2345-6789',
      canton: 'ESPARZA',
      professions: ['Medicina'],
      gender: 'male',
      resume: {
        degrees: ['Doctor en Medicina'],
        experience: [
          { company: 'Hospital San Juan', position: 'Médico Residente', years: 4 },
          { company: 'Clínica Privada', position: 'Médico General', years: 2 }
        ]
      },
      applications: []
    },
    {
      name: 'Ana Jiménez',
      identification: '3-3456-7890',
      canton: 'MONTE_DE_ORO',
      professions: ['Derecho', 'Administración de Empresas'],
      gender: 'female',
      resume: {
        degrees: ['Licenciatura en Derecho', 'MBA'],
        experience: [
          { company: 'Bufete Central', position: 'Abogada Junior', years: 3 },
          { company: 'Corporación Legal', position: 'Abogada Senior', years: 4 }
        ]
      },
      applications: []
    },
    {
      name: 'Luis Morales',
      identification: '4-4567-8901',
      canton: 'PUNTARENAS',
      professions: ['Arquitectura'],
      gender: 'male',
      resume: {
        degrees: ['Bachillerato en Arquitectura'],
        experience: [
          { company: 'Diseños Modernos', position: 'Arquitecto Junior', years: 2 },
          { company: 'Constructora Elite', position: 'Arquitecto Senior', years: 5 }
        ]
      },
      applications: []
    },
    {
      name: 'Sofia Vargas',
      identification: '5-5678-9012',
      canton: 'ESPARZA',
      professions: ['Marketing Digital', 'Psicología'],
      gender: 'other',
      resume: {
        degrees: ['Licenciatura en Psicología', 'Certificación en Marketing Digital'],
        experience: [
          { company: 'Agencia Creativa', position: 'Community Manager', years: 2 },
          { company: 'Marketing Pro', position: 'Especialista Digital', years: 3 }
        ]
      },
      applications: []
    },
    {
      name: 'Roberto Chen',
      identification: '6-6789-0123',
      canton: 'PUNTARENAS',
      professions: ['Contabilidad'],
      gender: 'male',
      resume: {
        degrees: ['Bachillerato en Contabilidad', 'CPA'],
        experience: [
          { company: 'Firma Contable ABC', position: 'Contador Junior', years: 3 },
          { company: 'Corporación Financiera', position: 'Contador Senior', years: 4 }
        ]
      },
      applications: []
    }
  ];

  try {
    const createdProfessionals = await Professional.insertMany(professionals);
    console.log(`✅ Created ${createdProfessionals.length} professionals`);
    return createdProfessionals;
  } catch (error) {
    console.error('❌ Error creating professionals:', error);
    return [];
  }
}

/**
 * Create job vacancies
 */
async function createJobVacancies(employers) {
  if (!employers.length) return [];

  const jobVacancies = [
    {
      title: 'Desarrollador Full Stack Senior',
      description: 'Desarrollo de aplicaciones web con React y Node.js',
      employer_id: employers[0]._id.toString(),
      area: 'Ingeniería de Software',
      canton: 'PUNTARENAS',
      status: 'active',
      requirements: ['React', 'Node.js', '5+ años experiencia'],
      salary_range: { min: 800000, max: 1200000 }
    },
    {
      title: 'Médico General',
      description: 'Atención médica general en hospital público',
      employer_id: employers[1]._id.toString(),
      area: 'Medicina',
      canton: 'ESPARZA',
      status: 'active',
      requirements: ['Licenciatura en Medicina', 'Colegiado'],
      salary_range: { min: 1000000, max: 1500000 }
    },
    {
      title: 'Abogado Corporativo',
      description: 'Asesoría legal para empresas',
      employer_id: employers[2]._id.toString(),
      area: 'Derecho',
      canton: 'MONTE_DE_ORO',
      status: 'active',
      requirements: ['Licenciatura en Derecho', '3+ años experiencia corporativa'],
      salary_range: { min: 700000, max: 1000000 }
    },
    {
      title: 'Arquitecto de Proyectos',
      description: 'Diseño y supervisión de proyectos de construcción',
      employer_id: employers[3]._id.toString(),
      area: 'Arquitectura',
      canton: 'PUNTARENAS',
      status: 'active',
      requirements: ['Licenciatura en Arquitectura', 'Colegiado'],
      salary_range: { min: 900000, max: 1300000 }
    },
    {
      title: 'Especialista en Marketing Digital',
      description: 'Gestión de campañas digitales y redes sociales',
      employer_id: employers[4]._id.toString(),
      area: 'Marketing Digital',
      canton: 'ESPARZA',
      status: 'active',
      requirements: ['Experiencia en redes sociales', 'Google Ads', 'Analytics'],
      salary_range: { min: 500000, max: 800000 }
    },
    {
      title: 'Analista de Sistemas',
      description: 'Análisis y diseño de sistemas de información',
      employer_id: employers[0]._id.toString(),
      area: 'Ingeniería de Software',
      canton: 'PUNTARENAS',
      status: 'active',
      requirements: ['Ingeniería en Sistemas', 'SQL', 'UML'],
      salary_range: { min: 600000, max: 900000 }
    },
    {
      title: 'Contador Senior',
      description: 'Gestión contable y financiera de la empresa',
      employer_id: employers[2]._id.toString(),
      area: 'Contabilidad',
      canton: 'PUNTARENAS',
      status: 'active',
      requirements: ['Licenciatura en Contabilidad', 'CPA', '4+ años experiencia'],
      salary_range: { min: 650000, max: 950000 }
    },
    {
      title: 'Desarrollador Frontend',
      description: 'Desarrollo de interfaces de usuario modernas',
      employer_id: employers[0]._id.toString(),
      area: 'Ingeniería de Software',
      canton: 'ESPARZA',
      status: 'active',
      requirements: ['React', 'TypeScript', 'CSS3', '3+ años experiencia'],
      salary_range: { min: 700000, max: 1000000 }
    },
    {
      title: 'Psicólogo Organizacional',
      description: 'Gestión del talento humano y desarrollo organizacional',
      employer_id: employers[4]._id.toString(),
      area: 'Psicología',
      canton: 'MONTE_DE_ORO',
      status: 'active',
      requirements: ['Licenciatura en Psicología', 'Especialización en RH'],
      salary_range: { min: 550000, max: 750000 }
    },
    {
      title: 'Ingeniero de Software Backend',
      description: 'Desarrollo de APIs y servicios backend escalables',
      employer_id: employers[1]._id.toString(),
      area: 'Ingeniería de Software',
      canton: 'PUNTARENAS',
      status: 'active',
      requirements: ['Java', 'Spring Boot', 'Microservicios', '4+ años experiencia'],
      salary_range: { min: 850000, max: 1250000 }
    },
    {
      title: 'Community Manager',
      description: 'Gestión de redes sociales y comunidades online',
      employer_id: employers[3]._id.toString(),
      area: 'Marketing Digital',
      canton: 'ESPARZA',
      status: 'closed',
      requirements: ['Experiencia en redes sociales', 'Creatividad'],
      salary_range: { min: 400000, max: 600000 }
    },
    {
      title: 'Médico Especialista',
      description: 'Especialista en cardiología para clínica privada',
      employer_id: employers[1]._id.toString(),
      area: 'Medicina',
      canton: 'PUNTARENAS',
      status: 'paused',
      requirements: ['Especialización en Cardiología', '5+ años experiencia'],
      salary_range: { min: 1500000, max: 2000000 }
    }
  ];

  try {
    const createdVacancies = await JobVacancy.insertMany(jobVacancies);
    console.log(`✅ Created ${createdVacancies.length} job vacancies`);
    return createdVacancies;
  } catch (error) {
    console.error('❌ Error creating job vacancies:', error);
    return [];
  }
}

/**
 * Create job applications
 */
async function createApplications(professionals, jobVacancies) {
  if (!professionals.length || !jobVacancies.length) return [];

  const applications = [
    {
      professional_id: professionals[0]._id.toString(), // María - Software Engineer
      jobvacancy_id: jobVacancies[0]._id.toString(), // Full Stack Developer
      status: 'pending'
    },
    {
      professional_id: professionals[0]._id.toString(), // María - Software Engineer
      jobvacancy_id: jobVacancies[5]._id.toString(), // Systems Analyst
      status: 'accepted'
    },
    {
      professional_id: professionals[1]._id.toString(), // Carlos - Doctor
      jobvacancy_id: jobVacancies[1]._id.toString(), // General Doctor
      status: 'pending'
    },
    {
      professional_id: professionals[2]._id.toString(), // Ana - Lawyer
      jobvacancy_id: jobVacancies[2]._id.toString(), // Corporate Lawyer
      status: 'rejected'
    },
    {
      professional_id: professionals[3]._id.toString(), // Luis - Architect
      jobvacancy_id: jobVacancies[3]._id.toString(), // Project Architect
      status: 'pending'
    },
    {
      professional_id: professionals[4]._id.toString(), // Sofia - Marketing
      jobvacancy_id: jobVacancies[4]._id.toString(), // Digital Marketing Specialist
      status: 'accepted'
    }
  ];

  try {
    const createdApplications = await Application.insertMany(applications);
    console.log(`✅ Created ${createdApplications.length} applications`);
    return createdApplications;
  } catch (error) {
    console.error('❌ Error creating applications:', error);
    return [];
  }
}

/**
 * Main seeding function
 */
async function seedDatabase() {
  console.log('🌱 Starting database seeding...\n');

  await connectDB();
  await clearData();

  const professions = await createProfessions();
  const employers = await createEmployers();
  const professionals = await createProfessionals();
  const jobVacancies = await createJobVacancies(employers);
  const applications = await createApplications(professionals, jobVacancies);

  console.log('\n🎉 Database seeding completed successfully!');
  console.log('\n📊 Summary:');
  console.log(`   • ${professions.length} professions`);
  console.log(`   • ${employers.length} employers`);
  console.log(`   • ${professionals.length} professionals`);
  console.log(`   • ${jobVacancies.length} job vacancies`);
  console.log(`   • ${applications.length} applications`);

  console.log('\n🚀 You can now test the GraphQL API at: http://localhost:4000/graphql');
  console.log('\n📝 Try these sample queries:');
  console.log('   • getEmployers');
  console.log('   • getProfessionalByIdentification(identification: "1-1234-5678")');
  console.log('   • getApplicantsByArea(area: "Ingeniería de Software")');
  console.log('   • getProfessionalsCountByArea');
  console.log('   • getProfessionalsCountByGender');

  await mongoose.connection.close();
  console.log('\n✅ Database connection closed');
}

// Run the seeding if this file is executed directly
if (require.main === module) {
  seedDatabase().catch(console.error);
}

module.exports = { seedDatabase };
