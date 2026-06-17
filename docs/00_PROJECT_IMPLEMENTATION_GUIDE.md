# 00_PROJECT_IMPLEMENTATION_GUIDE.md

# Secure Online Voting System with Aadhaar–Voter ID Verification

## Document Status

Status: APPROVED FOR IMPLEMENTATION

Version: 1.0

Purpose: Master Implementation Guide

Audience:

* Claude Code
* Developers
* Project Maintainers

---

# READ THIS DOCUMENT FIRST BEFORE ANY IMPLEMENTATION

This document serves as the master implementation guide for the Secure Online Voting System.

Before generating code, modifying code, creating APIs, changing database structures, or implementing new features, all referenced architecture documents must be reviewed.

The implementation must strictly follow the approved architecture and frozen design decisions defined within this project.

---

# Project Overview

## Project Title

Secure Online Voting System with Aadhaar–Voter ID Verification

---

## Problem Statement

Current voting systems require physical presence at polling stations and involve manual voter verification processes.

This project aims to provide a secure digital voting platform that verifies voter identity, prevents duplicate voting, preserves vote anonymity, supports constituency-based voting, and publishes election results transparently.

---

## Core Objective

Design and develop a secure online voting platform that:

* Validates Aadhaar–Voter ID linkage
* Supports constituency-based voting
* Prevents duplicate voting
* Preserves vote secrecy
* Publishes election results transparently
* Maintains auditability and security

---

# Project Scope

## In Scope

* Aadhaar–Voter ID verification
* Voter account activation
* JWT authentication
* Role-based authorization
* Election administration
* Constituency management
* Candidate management
* Vote casting
* Duplicate vote prevention
* Vote counting
* Result publication
* Audit logging
* Reporting and turnout statistics

---

## Out of Scope

* Real Aadhaar integration
* Government APIs
* Biometric authentication
* OTP verification
* Blockchain
* Distributed voting infrastructure
* Mobile applications
* Microservices architecture
* Real-world election deployment

---

# Approved Technology Stack

## Frontend

React

Libraries:

* React Router
* Axios

---

## Backend

Spring Boot

Frameworks:

* Spring Web
* Spring Data JPA
* Spring Security
* Bean Validation

---

## Database

PostgreSQL

Requirements:

* ACID Transactions
* Referential Integrity
* Foreign Key Constraints

---

## Security

* JWT Authentication
* BCrypt Password Hashing
* Spring Security
* Role-Based Access Control

---

## Deployment

Optional:

* Docker
* Docker Compose

---

# Architecture Documents

The following documents are considered authoritative.

Implementation must comply with them.

## Documents

01_PROJECT_OVERVIEW.md

02_TECH_STACK.md

03_DATABASE_DESIGN.md

04_ER_DIAGRAM.png

05_AUTHENTICATION_AUTHORIZATION.md

06_USER_MODULE.md

07_WORKFLOW_SPECIFICATION.md

08_API_CATALOG.md

09_SECURITY_GOVERNANCE.md

10_ARCHITECTURE_FREEZE.md

11_DEVELOPMENT_ORDER.md

---

# Architecture Freeze Rules

The architecture has been finalized and approved.

The following decisions are frozen.

---

## Database Rules

DO NOT:

* Create additional database tables
* Remove existing tables
* Modify vote secrecy design
* Store voter_id inside Vote table
* Store Aadhaar in plain text
* Store passwords in plain text

Use only approved tables:

* Election
* Constituency
* Voter
* Admin
* Candidate
* Vote
* VoterElectionParticipation
* ElectionResult
* AuditLog

---

## API Rules

DO NOT:

* Create additional APIs
* Modify endpoint URLs
* Modify request contracts
* Modify response contracts
* Change validation behavior

Use only the approved API Catalog.

Current API Count:

17 Endpoints

---

## Authentication Rules

Authentication design is frozen.

Use:

* Voter ID + Password login
* Aadhaar + Voter ID activation
* JWT authentication
* BCrypt password hashing
* Account locking after 5 failed attempts
* 15-minute lock duration
* 30-minute JWT expiry

DO NOT:

* Add OAuth
* Add Social Login
* Add Refresh Tokens
* Add Forgot Password flows
* Add OTP authentication

---

## Authorization Rules

Roles are frozen.

Use only:

* ROLE_VOTER
* ROLE_ADMIN

DO NOT create additional roles.

---

## Workflow Rules

Implementation must follow approved workflows.

DO NOT modify:

* Voter Verification Workflow
* Constituency Validation Workflow
* Vote Casting Workflow
* Duplicate Vote Prevention Workflow
* Vote Counting Workflow
* Result Publication Workflow

---

## Technology Rules

DO NOT introduce:

* Microservices
* Kafka
* Redis
* GraphQL
* Kubernetes
* Event Sourcing
* CQRS
* MongoDB
* Additional databases

Use only the approved technology stack.

---

# Security Requirements

Implementation must comply with:

* OWASP Risk Policy
* Secret Management Policy
* Data Privacy Planning
* Monitoring & Reliability Planning

Mandatory controls:

* BCrypt password hashing
* JWT authentication
* RBAC authorization
* Audit logging
* Output sanitization
* Input validation
* ACID transactions

---

# Vote Secrecy Requirements

This is the most important architectural rule.

The Vote table must NEVER contain:

* voter_id
* aadhaar
* email
* personal identifiers

Vote anonymity must be preserved at all times.

---

# Coding Standards

## General Rules

* Follow clean architecture principles
* Use DTOs for API communication
* Do not expose entities directly
* Use service layer for business logic
* Use repository layer for data access
* Use centralized exception handling
* Validate all incoming requests

---

## API Standards

Use:

* RESTful endpoints
* JSON requests
* JSON responses
* Standard response format

Follow the approved API Catalog exactly.

---

## Database Standards

* Use JPA entities
* Use foreign key relationships
* Use indexes defined in database design
* Use transactions where required

---

# Testing Strategy

Implementation shall follow incremental testing.

Rule:

Implement → Test → Fix → Commit → Continue

Never implement the entire system before testing.

---

## Testing Order

1. Project Setup
2. Database Layer
3. Security Foundation
4. Authentication Module
5. Voter Module
6. Admin Module
7. Election Lifecycle Module
8. Candidate Module
9. Voting Module
10. Result Module
11. Audit Module
12. Frontend Integration
13. End-to-End Testing

---

# Development Order

Implementation must follow:

1. Spring Boot Project Setup
2. PostgreSQL Integration
3. Database Entities
4. Repository Layer
5. Security Foundation
6. Authentication Module
7. Voter Module
8. Admin Setup Module
9. Election Lifecycle Module
10. Candidate Module
11. Voting Module
12. Result Module
13. Audit Module
14. Reporting Module
15. React Frontend
16. End-to-End Testing

Do not skip phases.

---

# Claude Code Instructions

Before implementing any module:

1. Read this document.
2. Review Architecture Freeze.
3. Review Database Design.
4. Review API Catalog.
5. Review Authentication Design.
6. Review Workflow Specification.
7. Confirm implementation is compatible with approved architecture.

Before generating code:

Confirm:

* No new APIs required
* No new tables required
* No new roles required
* No workflow changes required

If any architectural change appears necessary:

STOP.

Explain the issue.

Request approval before proceeding.

---

# Final Implementation Principle

The objective of this project is not to create additional features.

The objective is to correctly implement the approved architecture.

All implementation decisions must prioritize:

* Correctness
* Security
* Reliability
* Maintainability
* Vote Secrecy
* Architectural Consistency

over feature expansion.

---

# Implementation Status

Architecture: APPROVED

Database Design: APPROVED

Authentication Design: APPROVED

Workflow Design: APPROVED

API Catalog: APPROVED

Security Governance: APPROVED

Implementation Permission:

✅ APPROVED TO BEGIN DEVELOPMENT
