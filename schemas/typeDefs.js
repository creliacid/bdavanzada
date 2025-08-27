const { gql } = require('apollo-server-express');

const typeDefs = gql`
  enum Canton {
    PUNTARENAS
    ESPARZA
    MONTE_DE_ORO
  }

  enum ApplicationStatus {
    pending
    accepted
    rejected
  }

  type Employer {
    id: ID!
    type: String
    name: String
    identification: String
    canton: Canton
    jobs_offered: [String]
  }

  type Professional {
    id: ID!
    name: String
    identification: String
    canton: Canton
    professions: [String]
    gender: String
    resume: Resume
    applications: [String]
  }

  type JobVacancy {
    id: ID!
    title: String
    description: String
    employer_id: String
    area: String
    canton: Canton
  }

  type Application {
    professional_id: String
    jobvacancy_id: String
    date_applied: String
    status: ApplicationStatus
  }

  type Resume {
    degrees: [String]
    experience: [Experience]
  }

  type Experience {
    company: String
    position: String
    years: Int
  }

  type AreaCount {
    area: String
    count: Int
    percentage: Float
  }

  type GenderCount {
    male: Int
    female: Int
    other: Int
    total: Int
  }

  # Catálogo de profesiones
  type Profession {
    id: ID!
    name: String!
  }

  type Query {
    getEmployers: [Employer]
    getProfessional(id: ID!): Professional
    getProfessionalByIdentification(identification: String!): Professional
    getVacancies: [JobVacancy]
    getProfessionalsByArea(area: String!): [Professional]
    getProfessionalsCountByArea: [AreaCount]
    getProfessionalsCountByGender: GenderCount
    # Nuevos filtros por cantón
    getEmployersByCanton(canton: Canton!): [Employer]
    getProfessionalsByCanton(canton: Canton!): [Professional]
    getVacanciesByCanton(canton: Canton!): [JobVacancy]
    # Catálogo
    getProfessions: [Profession]
    # Postulantes reales por área
    getApplicantsByArea(area: String!): [Professional]
  }

  input EmployerInput {
    type: String
    name: String
    identification: String
    canton: Canton
    jobs_offered: [String]
  }

  input ProfessionalInput {
    name: String
    identification: String
    canton: Canton
    professions: [String]
    gender: String
    resume: ResumeInput
    applications: [String]
  }

  input JobVacancyInput {
    title: String
    description: String
    employer_id: String
    area: String
    canton: Canton
  }

  input ApplicationInput {
    professional_id: String
    jobvacancy_id: String
    status: ApplicationStatus
  }

  input ResumeInput {
    degrees: [String]
    experience: [ExperienceInput]
  }

  input ExperienceInput {
    company: String
    position: String
    years: Int
  }

  type Mutation {
    createEmployer(employerInput: EmployerInput): Employer
    createProfessional(professionalInput: ProfessionalInput): Professional
    createJobVacancy(jobVacancyInput: JobVacancyInput): JobVacancy
    createApplication(applicationInput: ApplicationInput): Application
    # Catálogo
    createProfession(name: String!): Profession
    bulkCreateProfessions(names: [String!]!): [Profession]
    # Cargas masivas
    bulkCreateEmployers(inputs: [EmployerInput!]!): [Employer]
    bulkCreateProfessionals(inputs: [ProfessionalInput!]!): [Professional]
    bulkCreateJobVacancies(inputs: [JobVacancyInput!]!): [JobVacancy]
  }
`;

module.exports = typeDefs;
