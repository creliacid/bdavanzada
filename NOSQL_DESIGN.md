# NoSQL Database Design Document

## Overview
This document describes the NoSQL database design for the Professionals Inventory API using MongoDB as the primary database system.

## Database: professionalsDB

### Collections Design

#### 1. employers
**Purpose**: Store information about companies and individuals offering job positions

**Schema:**
```javascript
{
  _id: ObjectId,
  type: String, // enum: ['Individual', 'Company']
  name: String, // required
  identification: String, // required, unique
  canton: String, // enum: ['PUNTARENAS', 'ESPARZA', 'MONTE_DE_ORO']
  jobs_offered: [String]
}
```

**Indexes:**
- `{ identification: 1 }` - Unique index for fast lookups and data integrity
- `{ canton: 1 }` - For canton-based filtering queries

**Design Decisions:**
- `identification` as unique constraint prevents duplicate employers
- `jobs_offered` as array of strings for flexibility in job descriptions
- `type` enum constrains valid employer types

#### 2. professionals
**Purpose**: Store professional profiles and resumes

**Schema:**
```javascript
{
  _id: ObjectId,
  name: String, // required
  identification: String, // required, unique
  canton: String, // enum: ['PUNTARENAS', 'ESPARZA', 'MONTE_DE_ORO']
  professions: [String], // validated against profession catalog
  gender: String, // enum: ['male', 'female', 'other']
  resume: {
    degrees: [String],
    experience: [{
      company: String,
      position: String,
      years: Number
    }]
  },
  applications: [String] // array of jobvacancy IDs
}
```

**Indexes:**
- `{ identification: 1 }` - Unique index for professional lookup
- `{ professions: 1 }` - Multi-key index for profession-based queries
- `{ canton: 1 }` - For geographical filtering
- `{ gender: 1 }` - For demographic reports

**Design Decisions:**
- Embedded `resume` document for atomic updates and performance
- `professions` array allows multiple professional areas per person
- `applications` as string array (trade-off: flexibility vs referential integrity)

#### 3. jobvacancies
**Purpose**: Store job position offerings from employers

**Schema:**
```javascript
{
  _id: ObjectId,
  title: String, // required
  description: String, // required
  employer_id: String, // required, references employers._id
  area: String, // required, validated against profession catalog
  canton: String // enum: ['PUNTARENAS', 'ESPARZA', 'MONTE_DE_ORO']
}
```

**Indexes:**
- `{ area: 1 }` - For area-based job searches
- `{ canton: 1 }` - For geographical job filtering
- `{ employer_id: 1 }` - For employer's job listings

**Design Decisions:**
- `employer_id` as string for flexibility (trade-off vs ObjectId references)
- `area` validated against profession catalog for data consistency

#### 4. applications
**Purpose**: Track job applications submitted by professionals

**Schema:**
```javascript
{
  _id: ObjectId,
  professional_id: String, // references professionals._id
  jobvacancy_id: String, // references jobvacancies._id
  date_applied: Date, // default: Date.now
  status: String // enum: ['pending', 'accepted', 'rejected']
}
```

**Indexes:**
- `{ professional_id: 1, date_applied: 1 }` - For monthly application limit enforcement
- `{ jobvacancy_id: 1 }` - For job-specific application queries
- `{ status: 1 }` - For application status filtering

**Design Decisions:**
- Separate collection for applications enables complex queries and reporting
- `date_applied` index supports monthly limit business rule (3 applications/month)

#### 5. professions
**Purpose**: Catalog of valid professional areas/fields

**Schema:**
```javascript
{
  _id: ObjectId,
  name: String // required, unique
}
```

**Indexes:**
- `{ name: 1 }` - Unique index for catalog integrity and fast validation

**Design Decisions:**
- Simple catalog design for easy maintenance and validation
- Acts as reference data for `professionals.professions` and `jobvacancies.area`

## Design Trade-offs and Justifications

### 1. String References vs ObjectId References
**Current Choice**: String references for cross-collection relationships

**Pros:**
- Flexibility in data migration and testing
- Simpler queries without populate operations
- No automatic cascade deletion concerns

**Cons:**
- No referential integrity enforcement at database level
- Manual validation required in application layer
- Potential for orphaned references

**Future Consideration**: Migrate to ObjectId with `ref` for stronger data integrity

### 2. Embedded vs Referenced Documents
**Current Choice**: Embedded resume in professionals collection

**Pros:**
- Atomic updates for professional + resume data
- Better read performance (single query)
- Resume data is tightly coupled to professional

**Cons:**
- Document size growth with extensive experience
- No independent resume queries

### 3. Canton Enum Validation
**Implementation**: Enum validation at both Mongoose and GraphQL levels

**Benefits:**
- Data consistency across the system
- Prevention of invalid geographical data
- Clear API contract definition

### 4. Application Limit Enforcement
**Implementation**: Business logic in resolvers with date-based queries

**Benefits:**
- Flexible business rule implementation
- Audit trail through date_applied field
- Supports monthly reporting requirements

## Performance Considerations

### Query Patterns
1. **Employer lookups by identification**: O(1) with unique index
2. **Professional searches by area**: O(log n) with professions index
3. **Job vacancy filtering by canton/area**: O(log n) with respective indexes
4. **Monthly application counting**: O(log n) with compound index

### Scalability Recommendations
1. **Sharding Strategy**: Shard by canton for geographical distribution
2. **Read Replicas**: For reporting queries and high-read scenarios
3. **Aggregation Pipeline**: For complex statistical reports
4. **Connection Pooling**: Optimize database connections

## Data Integrity Rules

### Application Level Validations
1. **Profession Catalog Validation**: All professional areas must exist in catalog
2. **Monthly Application Limit**: Maximum 3 applications per professional per month
3. **Reference Validation**: Employer and professional existence checks
4. **Canton Consistency**: Enum validation across all collections

### Database Level Constraints
1. **Unique Constraints**: identification fields in employers and professionals
2. **Required Fields**: Critical business data marked as required
3. **Enum Validation**: Canton and status field restrictions

## Backup and Recovery Strategy
1. **Daily Backups**: Full database snapshots
2. **Point-in-Time Recovery**: Transaction log backups
3. **Replica Set Configuration**: For high availability
4. **Geographic Distribution**: Cross-region replicas for disaster recovery

## Security Considerations
1. **Connection Security**: TLS encryption for database connections
2. **Authentication**: MongoDB user authentication
3. **Authorization**: Role-based access control
4. **Data Sanitization**: Input validation and sanitization
5. **Audit Logging**: Track data modifications and access patterns
