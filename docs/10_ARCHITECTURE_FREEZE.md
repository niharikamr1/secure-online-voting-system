# 10_ARCHITECTURE_FREEZE.md

# Secure Online Voting System

## Architecture Freeze (Final MVP v1)

---

# Document Information

| Property      | Value                       |
| ------------- | --------------------------- |
| Document Name | Architecture Freeze         |
| Project       | Secure Online Voting System |
| Version       | MVP v1                      |
| Status        | FINALIZED                   |
| Change Status | Frozen for Implementation   |

---

# Purpose

This document defines the final approved architecture of the Secure Online Voting System.

It serves as the highest-level architectural reference for:

* Frontend Development
* Backend Development
* Database Development
* Security Configuration
* API Development
* Testing

All implementation must comply with this document.

No new technologies, modules, databases, services, authentication mechanisms, or workflows may be introduced unless the architecture is formally updated.

---

# System Objective

Develop a secure online voting platform that:

* Verifies voters through Aadhaar–Voter ID linkage
* Supports constituency-based voting
* Prevents duplicate voting
* Preserves vote anonymity
* Publishes election results transparently
* Maintains auditability and reliability

---

# Architectural Principles

The system follows:

1. One Person = One Vote
2. Vote Secrecy
3. Strong Authentication
4. Role-Based Authorization
5. ACID Transaction Consistency
6. Auditability
7. Data Integrity
8. Simplicity for MVP
9. Maintainability
10. Security by Default

---

# Architecture Style

Architecture Type:

Monolithic Web Application

Frontend and Backend are separated.

Communication:

REST APIs

Protocol:

HTTPS (Production)
HTTP (Local Development)

---

# Technology Freeze

## Frontend

React

Libraries:

* React Router
* Axios

Purpose:

* User Interface
* API Consumption
* Role-Based Screens

---

## Backend

Spring Boot

Purpose:

* Business Logic
* API Layer
* Security Layer
* Transaction Management

---

## Security

Spring Security

JWT Authentication

BCrypt Password Hashing

Purpose:

* Authentication
* Authorization
* Password Protection

---

## Database

PostgreSQL

Purpose:

* Persistent Storage
* Transaction Management
* Relational Integrity

---

## Deployment

Docker (Optional)

Docker Compose (Optional)

Not required for initial development.

---

# User Architecture

## User Types

### VOTER

Responsibilities:

* Activate Account
* Login
* View Candidates
* Cast Vote
* View Results

Restrictions:

* No Election Management
* No Audit Access
* No Administrative Actions

---

### ADMIN

Responsibilities:

* Manage Elections
* Manage Candidates
* Manage Constituencies
* Manage Voters
* Publish Results
* View Audit Logs

Restrictions:

* Cannot Cast Votes

---

# Authentication Architecture

## Account Activation

First-Time Flow:

Aadhaar Number

↓

Voter ID

↓

Linkage Verification

↓

Password Creation

↓

Account Activation

---

## Login

Credentials:

Voter:

* Voter ID
* Password

Admin:

* Username
* Password

---

## Authentication Method

JWT

Token Expiry:

30 Minutes

---

## Password Protection

BCrypt

Passwords are never stored in plain text.

---

## Account Security

Lock account after:

5 failed login attempts

Lock Duration:

15 Minutes

---

# Authorization Architecture

Authorization Model:

Role-Based Access Control (RBAC)

Roles:

* ROLE_VOTER
* ROLE_ADMIN

Enforcement:

Spring Security

---

# Database Architecture

Database Engine:

PostgreSQL

Normalization:

Third Normal Form (3NF)

Transaction Support:

ACID Compliant

---

# Core Entities

1. Election
2. Constituency
3. Voter
4. Admin
5. Candidate
6. Vote
7. VoterElectionParticipation
8. ElectionResult
9. AuditLog

---

# Vote Secrecy Architecture

Critical Design Rule:

Vote records must never contain voter identity.

---

## Voter

Stores:

* voter_id

---

## Participation

Stores:

* voter_id
* election_id
* has_voted

---

## Vote

Stores:

* candidate_id

Does NOT Store:

* voter_id
* aadhaar
* email
* voter information

---

## Result

The system cannot determine which voter selected which candidate.

Vote anonymity is preserved.

---

# Duplicate Vote Prevention Architecture

Enforcement Mechanism:

VoterElectionParticipation

Constraint:

UNIQUE(voter_id, election_id)

Fields:

* has_voted
* voted_at

Purpose:

Allow one vote per election.

---

# Election Lifecycle

DRAFT

↓

ACTIVE

↓

CLOSED

↓

PUBLISHED

---

# Election Opening Behavior

When election status becomes ACTIVE:

Automatically generate:

VoterElectionParticipation

records for eligible voters.

Initial Values:

has_voted = FALSE

voted_at = NULL

---

# Vote Casting Architecture

Vote casting must execute inside a database transaction.

Transaction Steps:

1. Validate Election Status
2. Validate Participation Record
3. Validate has_voted = FALSE
4. Insert Vote
5. Update Participation
6. Insert Audit Log

COMMIT

If failure:

ROLLBACK

---

# API Architecture

Style:

REST API

Base URL:

/api/v1

Authentication:

JWT Bearer Token

Response Format:

Standardized JSON

Total Approved APIs:

17

Reference:

08_API_CATALOG.md

---

# Security Architecture

Authentication:

* JWT
* BCrypt

Authorization:

* RBAC

Security Controls:

* Account Locking
* Audit Logging
* Input Validation
* Output Sanitization
* Rate Limiting

Reference:

09_SECURITY_GOVERNANCE.md

---

# Monitoring Architecture

Metrics:

* Response Time
* Error Rate
* Throughput

Logging:

* Authentication Events
* Voting Events
* Administrative Events
* System Errors

Health Check:

GET /health

---

# Data Privacy Architecture

Sensitive Data:

* Aadhaar Number
* Aadhaar Hash
* Password Hash
* JWT Tokens

Protection:

SHA-256(aadhaar + application_salt)

BCrypt Password Hashing

---

# Out of Scope

The following are intentionally excluded from MVP:

* Biometric Authentication
* OTP Authentication
* Refresh Tokens
* Multi-Factor Authentication
* Microservices
* Redis
* Kafka
* Kubernetes
* Email Notifications
* SMS Notifications
* Real Government Integrations
* Blockchain Voting
* Distributed Vote Storage

---

# Approved Documents

01_PROJECT_OVERVIEW.md

02_TECH_STACK.md

03_DATABASE_DESIGN.md

05_AUTHENTICATION_AUTHORIZATION.md

06_USER_MODULE.md

07_WORKFLOW_SPECIFICATION.md

08_API_CATALOG.md

09_SECURITY_GOVERNANCE.md

---

# Architecture Freeze Statement

This architecture is officially frozen for MVP implementation.

All development activities must comply with:

* Technology Freeze
* Database Freeze
* API Freeze
* Security Freeze
* Workflow Freeze

No architectural additions, substitutions, or deviations are permitted without an explicit architecture revision.

---

# Final Status

Architecture Status:

FROZEN

Implementation Status:

READY

Backend Development:

READY

Frontend Development:

READY

Database Development:

READY

Testing:

READY

Project Phase:

IMPLEMENTATION


Architecture Review Status

Reviewed: Yes

Open Issues Resolved:
- Candidate endpoint role behavior
- Health endpoint classification
- Admin DTO contracts

Remaining findings are accepted MVP tradeoffs.