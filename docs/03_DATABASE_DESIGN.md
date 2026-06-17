# 03_DATABASE_DESIGN.md

# Secure Online Voting System

## Database Design Blueprint (Finalized MVP v2)

---

# Document Information

| Property            | Value                       |
| ------------------- | --------------------------- |
| Document Name       | Database Design Blueprint   |
| Project             | Secure Online Voting System |
| Version             | MVP v2                      |
| Status              | Approved for Implementation |
| Database Engine     | PostgreSQL                  |
| Normalization Level | Third Normal Form (3NF)     |
| Transaction Support | ACID Compliant              |

---

# Purpose

This document defines the finalized database architecture for the Secure Online Voting System.

The database is designed to support:

* Secure voter verification
* Constituency-based voting
* Duplicate vote prevention
* Vote secrecy
* Election result generation
* Administrative auditing

This document is considered the authoritative database reference for:

* PostgreSQL Schema Creation
* Spring Boot Entity Design
* JPA Relationship Mapping
* Repository Development
* Database Testing

The design is frozen and approved for implementation.

No database entities, relationships, or constraints may be modified without architectural approval.

---

# Database Technology

## Database Engine

PostgreSQL

---

## Database Characteristics

* ACID Transactions
* Referential Integrity
* Foreign Key Constraints
* Index Support
* Concurrency Control
* SQL Standard Compliance

---

# Database Design Goals

The database is designed to ensure:

* One Person = One Vote
* Vote Secrecy
* Data Integrity
* Reliability
* Auditability
* Scalability
* Fast Candidate Retrieval
* Accurate Result Generation
* Multi-Election Support

---

# Core Entities

The database contains the following approved entities:

1. Election
2. Constituency
3. Voter
4. Admin
5. Candidate
6. Vote
7. VoterElectionParticipation
8. ElectionResult
9. AuditLog

No additional entities are permitted without architectural approval.

---

# Entity Relationship Overview

Election
│
├── Candidate
│
├── Vote
│
├── ElectionResult
│
└── VoterElectionParticipation

Constituency
│
├── Voter
│
├── Candidate
│
└── Vote

Voter
│
└── VoterElectionParticipation

Admin
│
└── AuditLog

---

# TABLE: Election

## Purpose

Stores election information.

### Columns

* election_id (PK)
* election_name
* start_time
* end_time
* status
* created_at

### Status Values

* DRAFT
* ACTIVE
* CLOSED
* PUBLISHED

### Indexes

* PK(election_id)
* INDEX(status)

### Retention

Permanent

---

# TABLE: Constituency

## Purpose

Stores voting constituencies.

### Columns

* constituency_id (PK)
* constituency_name
* state
* created_at

### Indexes

* PK(constituency_id)
* INDEX(constituency_name)

### Retention

Permanent

---

# TABLE: Voter

## Purpose

Stores voter identity information.

### Columns

* voter_id (PK)
* aadhaar_hash (UNIQUE)
* full_name
* email (UNIQUE)
* password_hash
* constituency_id (FK)
* is_activated
* failed_login_attempts
* account_locked_until
* created_at

### Important Notes

Aadhaar numbers are never stored directly.

Store:

SHA-256(aadhaar + application_salt)

Passwords are stored using BCrypt.

### Indexes

* PK(voter_id)
* UNIQUE(aadhaar_hash)
* UNIQUE(email)
* INDEX(constituency_id)

### Retention

5 Years

---

# TABLE: Admin

## Purpose

Stores administrator accounts.

### Columns

* admin_id (PK)
* username (UNIQUE)
* password_hash
* role
* created_at

### Role Values

* SUPER_ADMIN
* ADMIN

### Indexes

* PK(admin_id)
* UNIQUE(username)

### Retention

Permanent

---

# TABLE: Candidate

## Purpose

Stores election candidates.

### Columns

* candidate_id (PK)
* candidate_name
* party_name
* constituency_id (FK)
* election_id (FK)
* created_at

### Relationships

* One Election → Many Candidates
* One Constituency → Many Candidates

### Indexes

* PK(candidate_id)
* INDEX(election_id)
* INDEX(constituency_id)

### Retention

Permanent

---

# TABLE: Vote

## Purpose

Stores cast votes.

### Columns

* vote_id (PK)
* candidate_id (FK)
* election_id (FK)
* constituency_id (FK)
* timestamp

### Critical Security Rule

The Vote table must NEVER store:

* voter_id
* aadhaar
* voter information
* email

This guarantees vote anonymity.

### Relationships

* One Candidate → Many Votes
* One Election → Many Votes
* One Constituency → Many Votes

### Indexes

* PK(vote_id)
* INDEX(candidate_id)
* INDEX(election_id)
* INDEX(timestamp)

### Retention

Permanent

---

# TABLE: VoterElectionParticipation

## Purpose

Tracks whether a voter has already voted in a specific election.

### Reason

A voter can vote once in Election 2026 and again in Election 2031.

Using a single has_voted flag would fail.

### Columns

* participation_id (PK)
* voter_id (FK)
* election_id (FK)
* has_voted
* voted_at
* created_at

### Unique Constraint

UNIQUE(voter_id, election_id)

This guarantees:

One voter can participate only once per election.

### Indexes

* PK(participation_id)
* UNIQUE(voter_id, election_id)
* INDEX(election_id)

### Retention

Permanent

---

# TABLE: ElectionResult

## Purpose

Stores finalized election results after counting is completed.

### Reason

Avoid recalculating results repeatedly from millions of votes.

### Columns

* result_id (PK)
* election_id (FK)
* candidate_id (FK)
* vote_count
* rank
* published_at

### Relationships

* One Election → Many Results
* One Candidate → One Result Per Election

### Indexes

* PK(result_id)
* INDEX(election_id)
* INDEX(candidate_id)

### Retention

Permanent

---

# TABLE: AuditLog

## Purpose

Stores security and operational events.

### Columns

* log_id (PK)
* actor_type
* actor_id
* action
* ip_address
* created_at

### Actor Types

* VOTER
* ADMIN
* SYSTEM

### Sample Actions

* LOGIN_SUCCESS
* LOGIN_FAILED
* ACCOUNT_ACTIVATED
* VOTE_CAST
* RESULT_PUBLISHED
* ELECTION_CREATED
* ACCOUNT_LOCKED

### Indexes

* PK(log_id)
* INDEX(action)
* INDEX(created_at)

### Retention

3 Years

---

# Vote Secrecy Design

## Principle

A voter's identity must never be linked to a selected candidate.

### Implementation

Voter Table

* voter_id

Participation Table

* voter_id
* election_id
* has_voted

Vote Table

* candidate_id

No voter_id exists inside Vote.

### Result

* Vote anonymity preserved
* Vote counting supported
* Duplicate voting prevented

---

# Vote Casting Transaction

BEGIN TRANSACTION

1. Verify Election Status = ACTIVE
2. Fetch Participation Record
3. Verify has_voted = FALSE
4. Insert Vote
5. Update Participation
6. Insert AuditLog

COMMIT

If any step fails:

ROLLBACK

### Benefits

* Prevents duplicate voting
* Ensures consistency
* Supports concurrent users
* Guarantees reliability

---

# Normalization Strategy

Database follows Third Normal Form (3NF).

### Benefits

* Eliminates duplicate data
* Reduces update anomalies
* Improves consistency
* Easier maintenance

All relationships are maintained through Foreign Keys.

---

# Data Retention Policy

| Entity                | Retention |
| --------------------- | --------- |
| Election              | Permanent |
| Constituency          | Permanent |
| Candidate             | Permanent |
| Vote                  | Permanent |
| ElectionResult        | Permanent |
| Admin                 | Permanent |
| Voter                 | 5 Years   |
| AuditLog              | 3 Years   |
| Participation Records | Permanent |

---

# Final Security Principles

## One Person = One Vote

Enforced by:

UNIQUE(voter_id, election_id)

inside VoterElectionParticipation.

---

## Vote Secrecy

Vote records never contain voter identity.

---

## Password Security

BCrypt hashing.

---

## Aadhaar Protection

SHA-256 with application salt.

---

## Transactional Consistency

Vote casting uses ACID transactions.

---

# Final Database Architecture

Election
│
├── Candidate
│
├── Vote
│
├── ElectionResult
│
└── VoterElectionParticipation

Constituency
│
├── Voter
│
├── Candidate
│
└── Vote

Voter
│
└── VoterElectionParticipation

Admin
│
└── AuditLog

---

# Database Summary

Database Engine: PostgreSQL

Normalization: Third Normal Form (3NF)

Transaction Support: ACID Compliant

Version: Database Design Freeze (MVP v2)

Status: Approved for Implementation

Ready for Entity Development: Yes
