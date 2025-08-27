# Professionals Inventory API (GraphQL + MongoDB)

Backend service built with Express, Apollo Server (GraphQL), and MongoDB (Mongoose) to manage employers, professionals, job vacancies, applications, and a professions catalog. Features distributed analytics processing with MapReduce and Worker Threads, plus MongoDB replica set support for high availability.

## Stack
- Node.js + Express
- Apollo Server (GraphQL)
- MongoDB + Mongoose (with Replica Set support)
- Worker Threads (for distributed processing)
- MapReduce (for large-scale analytics)
- Batch scripts for automated setup

## Prerequisites
- Node.js 18+
- MongoDB Server 8.0+ installed locally
- For replica set features: MongoDB with replica set support
- For analytics: Sufficient system resources for worker threads (recommended: 4+ CPU cores)

## 🚀 Quick Setup

### 1. Environment Setup
Copy the environment example and adjust values:
```bash
cp .env.example .env
# On Windows PowerShell: Copy-Item .env.example .env
```

### 2. Install Dependencies
```bash
npm install
```

### 3. MongoDB Replica Set Setup (Required)
**Option A - Automated (Recommended):**
```bash
# Start MongoDB replica set (3 instances)
scripts\start-replica-set.bat

# Initialize replica set
node scripts\init-replica-set.js
```

**Option B - Manual Setup:**
Open 3 terminals and run:
```bash
# Terminal 1
"D:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --replSet rs0 --port 27017 --dbpath "data\rs0-0" --logpath "logs\rs0-0.log" --logappend --bind_ip localhost

# Terminal 2  
"D:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --replSet rs0 --port 27018 --dbpath "data\rs0-1" --logpath "logs\rs0-1.log" --logappend --bind_ip localhost

# Terminal 3
"D:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" --replSet rs0 --port 27019 --dbpath "data\rs0-2" --logpath "logs\rs0-2.log" --logappend --bind_ip localhost
```

Then initialize:
```bash
node scripts\init-replica-set.js
```

### 4. Seed Test Data
```bash
node seed-data.js
```

### 5. Start Application
```bash
# Development
npm run dev

# Production
npm start
```

Server will be available at:
- GraphQL Playground: `http://localhost:4000/graphql`

## 🔧 MongoDB Replica Set Management

### Setup Scripts Available:
- `scripts\start-replica-set.bat` - Automated replica set startup (Windows)
- `scripts\init-replica-set.js` - Initialize/verify replica set configuration
- `scripts\setup-replica-set.js` - Legacy setup script (use new scripts instead)
- `scripts\setup-replica-set-simple.js` - Alternative setup with manual instructions

### Connection String:
```
mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0
```

### Stop MongoDB:
```bash
taskkill /F /IM mongod.exe
```

## 📊 Distributed Analytics PoC
Advanced analytics using MapReduce and Worker Threads:

### Analytics Commands:
```bash
# Complete analytics suite (recommended)
node run-analytics-poc.js full --workers 2 --export

# Professional distribution analysis
node run-analytics-poc.js distribution

# Skills gap analysis  
node run-analytics-poc.js skills-gap

# Performance comparison test
node run-analytics-poc.js performance --verbose

# System status
node run-analytics-poc.js status
```

### Analytics Features:
- **Professional Distribution**: Analyzes professional distribution across areas, cantons, and demographics
- **Skills Gap Analysis**: Compares job demand vs professional supply to identify market gaps
- **Worker Thread Pool**: Parallel processing for improved performance
- **MapReduce Jobs**: Large-scale data processing capabilities
- **Report Export**: JSON reports with comprehensive analytics

### Sample Analytics Output:
- Professional distribution by area and canton
- Job demand vs supply analysis
- Skills gap identification
- Performance metrics and execution times
- Detailed demographic breakdowns

## Environment Variables
- `MONGO_URI` (required): MongoDB connection string. 
  - **For Replica Set**: `mongodb://localhost:27017,localhost:27018,localhost:27019/professionalsDB?replicaSet=rs0`
  - **Single Instance**: `mongodb://localhost:27017/professionalsDB`
- `PORT` (optional): API port. Default: `4000`

## 🛠️ Troubleshooting

### Common Issues:

**MongoDB Connection Errors:**
- Ensure MongoDB replica set is running: `scripts\start-replica-set.bat`
- Verify replica set status: `node scripts\init-replica-set.js`
- Check if ports are available: `netstat -an | findstr :27017`

**Replica Set Initialization Fails:**
- Stop all MongoDB processes: `taskkill /F /IM mongod.exe`
- Clean data directories: `Remove-Item -Path "data\rs0-*" -Recurse -Force`
- Restart setup: `scripts\start-replica-set.bat`

**Analytics Performance Issues:**
- Reduce worker count: `--workers 2` instead of `--workers 4`
- Ensure sufficient RAM (4GB+ recommended)
- Close unnecessary applications

**Worker Exit Code Warnings:**
- Fixed in current version with graceful shutdown handling
- Workers now properly close MongoDB connections on exit

## Detailed Implementation Guide

### Report 1: Employers List (Identification, Name, Jobs Offered)

**Query:**
```graphql
query GetEmployers {
  getEmployers {
    id
    identification
    name
    jobs_offered
    type
    canton
  }
}
```

**Steps to execute:**
1. Start the server: `npm run dev`
2. Open GraphQL Playground: `http://localhost:4000/graphql`
3. First, create some employers using the seed data or mutations
4. Execute the query above
5. Expected output: List of all employers with their identification, name, and jobs offered

### Report 2: Specific Professional by Parameter (Identification, Name, Professions)

**Option A - Direct query (recommended):**
```graphql
query GetProfessionalByIdentification {
  getProfessionalByIdentification(identification: "1-1234-5678") {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```

**Option B - With variables:**
```graphql
query GetProfessionalByIdentification($identification: String!) {
  getProfessionalByIdentification(identification: $identification) {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```
Variables:
```json
{
  "identification": "1-1234-5678"
}
```

**Valid identifications to test:**
- `"1-1234-5678"` (Ana García)
- `"2-2345-6789"` (Carlos Rodríguez)  
- `"3-3456-7890"` (María López)
- `"4-4567-8901"` (José Martínez)
- `"5-5678-9012"` (Laura Fernández)
- `"6-6789-0123"` (Roberto Chen)

**Alternative - Query by MongoDB ID:**
```graphql
query GetProfessional($id: ID!) {
  getProfessional(id: $id) {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```
Variables: `{"id": "PROFESSIONAL_MONGODB_ID"}`

### Report 3: Job Vacancies Inventory

**Query:**
```graphql
query GetVacancies {
  getVacancies {
    id
    title
    description
    employer_id
    area
    canton
  }
}
```

**Steps to execute:**
1. Execute the query in GraphQL Playground
2. Expected output: Complete list of all job vacancies with details

### Report 4: Applicants by Area

**Option A - Direct query (recommended):**
```graphql
query GetApplicantsByArea {
  getApplicantsByArea(area: "Ingeniería de Software") {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```

**Option B - With variables:**
```graphql
query GetApplicantsByArea($area: String!) {
  getApplicantsByArea(area: $area) {
    id
    identification
    name
    professions
    canton
    gender
  }
}
```
Variables:
```json
{
  "area": "Ingeniería de Software"
}
```

**Valid areas to test:**
- `"Ingeniería de Software"`
- `"Medicina"`
- `"Derecho"`
- `"Arquitectura"`
- `"Marketing Digital"`
- `"Contabilidad"`
- `"Psicología"`

### Report 5: Professional Count and Percentage by Area

**Query:**
```graphql
query GetProfessionalsCountByArea {
  getProfessionalsCountByArea {
    area
    count
    percentage
  }
}
```

**Steps to execute:**
1. Execute the query (no variables needed)
2. Expected output: Statistics showing count and percentage of professionals per area

### Report 6: Professional Count by Gender

**Query:**
```graphql
query GetProfessionalsCountByGender {
  getProfessionalsCountByGender {
    male
    female
    other
    total
  }
}
```

**Steps to execute:**
1. Execute the query (no variables needed)
2. Expected output: Count of professionals by gender including 'other' category

## 📁 Project Structure
```
├── src/
│   └── index.js                    # App bootstrap (Express + Apollo Server)
├── config/
│   └── db.js                       # Database connection using MONGO_URI
├── schemas/
│   └── typeDefs.js                 # GraphQL schema (types, queries, mutations)
├── resolvers/
│   └── resolvers.js                # GraphQL resolvers (business logic)
├── models/                         # Mongoose models
│   ├── Employer.js
│   ├── Professional.js
│   ├── JobVacancy.js
│   ├── Application.js
│   └── Profession.js
├── scripts/                        # Setup and utility scripts
│   ├── start-replica-set.bat       # Automated replica set startup (Windows)
│   ├── init-replica-set.js         # Initialize/verify replica set
│   ├── setup-replica-set.js        # Legacy setup script
│   └── setup-replica-set-simple.js # Alternative setup with instructions
├── analytics/                      # Distributed processing implementation
│   ├── mapreduce-jobs/             # MapReduce analytics jobs
│   │   ├── professional-distribution.js
│   │   └── skills-gap-analysis.js
│   ├── workers/                    # Worker thread pool implementation
│   │   └── analytics-worker.js
│   └── analytics-orchestrator.js   # Coordinates distributed processing
├── data/                           # MongoDB data directories (auto-created)
│   ├── rs0-0/                      # Primary replica set member
│   ├── rs0-1/                      # Secondary replica set member
│   └── rs0-2/                      # Secondary replica set member
├── logs/                           # MongoDB log files (auto-created)
├── run-analytics-poc.js            # Main analytics PoC runner
├── seed-data.js                    # Database seeding script
├── .env                            # Environment variables
└── README.md                       # This file
```

## Data model highlights
- Catalog of professions (`Profession`) used to validate `Professional.professions` and `JobVacancy.area`.
- Applications limited to 3 per month per professional (enforced in resolver).

## Useful queries/mutations
See example files in the repository root:
- `graphql-seed-and-reports.graphql`: Complete query examples and reports

Typical flow:
1. Create professions (catalog): `createProfession` or `bulkCreateProfessions`.
2. Create employers and professionals: `createEmployer`, `bulkCreateEmployers`, `createProfessional`, `bulkCreateProfessionals`.
3. Create job vacancies: `createJobVacancy`, `bulkCreateJobVacancies` (area validated against catalog).
4. Create applications: `createApplication` (enforces 3-per-month limit).
5. Reports:
   - Employers list: `getEmployers`
   - Specific professional: `getProfessional(id)`
   - Vacancies inventory: `getVacancies`
   - Applicants by area: `getApplicantsByArea(area)`
   - Professionals count by area: `getProfessionalsCountByArea`
   - Professionals count by gender: `getProfessionalsCountByGender`

## 🚀 Recent Updates & Improvements

### ✅ Fixed Issues:
- **MongoDB Replica Set Setup**: Resolved "node not started with replication enabled" errors
- **Worker Exit Code Warnings**: Implemented graceful shutdown handling for worker threads
- **Enhanced Test Data**: Added 12 diverse job vacancies with active status for realistic analytics
- **Automated Setup Scripts**: Created reliable batch scripts for Windows environments

### 🔧 Technical Improvements:
- **Native MongoDB Driver Integration**: Replica set initialization using Node.js MongoDB driver
- **Graceful Worker Shutdown**: Workers properly close MongoDB connections before exiting
- **Enhanced Error Handling**: Better error messages and troubleshooting guidance
- **Cross-Platform Compatibility**: Improved support for Windows environments

## 📊 Advanced Analytics Features

### MapReduce Jobs
- **Professional Distribution Analysis**: Analyzes professional distribution across areas, cantons, and demographics
- **Skills Gap Analysis**: Compares job demand vs professional supply to identify market gaps
- **Real-time Processing**: Processes large datasets efficiently using distributed computing

### Worker Thread Pool
- **Parallel Processing**: Distributes heavy computational tasks across multiple worker threads
- **Performance Optimization**: Significantly improves processing time for large datasets
- **Resource Management**: Intelligent task queuing and worker allocation
- **Graceful Shutdown**: Proper cleanup and connection management

### Analytics Orchestrator
- **Distributed Coordination**: Manages MapReduce jobs and worker threads
- **Report Generation**: Exports comprehensive analytics reports in JSON format
- **Performance Monitoring**: Tracks execution times and system performance
- **Memory Management**: Efficient handling of large datasets

## 📝 Notes and Recommendations
- **Canton Enum**: Canton is modeled as an enum in GraphQL; ensure stored values match schema enum names
- **Database Relations**: Currently using string references (`employer_id`, `professional_id`); consider `ObjectId` with `ref` for stronger integrity
- **Production Deployment**: Use replica set configuration for high availability and fault tolerance
- **System Resources**: Analytics features require sufficient resources; recommended 4+ CPU cores and 4GB+ RAM
- **Worker Configuration**: Adjust worker count based on available CPU cores (typically CPU cores - 1)
- **Data Persistence**: MongoDB data and logs are stored in `data/` and `logs/` directories respectively

## License
ISC
