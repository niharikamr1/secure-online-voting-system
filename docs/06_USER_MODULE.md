# 06_USER_MODULE.md

# Secure Online Voting System

## User Module Specification (Finalized MVP v1)

---

# Document Information

| Property      | Value                       |
| ------------- | --------------------------- |
| Document Name | User Module Specification   |
| Project       | Secure Online Voting System |
| Version       | MVP v1                      |
| Status        | Approved for Implementation |

---

# Purpose

This document defines the users of the Secure Online Voting System, their responsibilities, permissions, restrictions, access rights, user journeys, and functional ownership.

It serves as the authoritative reference for:

* Role Design
* Access Control
* UI Screen Design
* Backend Authorization
* API Permission Mapping
* User Experience Design

The user model is frozen and approved for implementation.

---

# User Overview

The system supports two user categories:

1. Voter
2. Election Administrator

These users interact with the system through different workflows and have different permissions.

---

# User Type 1: Voter

## Description

A voter is the primary user of the system.

A voter participates in elections after successfully activating an account and authenticating through the system.

The voter is allowed to view election information and cast exactly one vote per election.

---

## Responsibilities

The voter is responsible for:

* Activating an account
* Authenticating identity
* Viewing personal voter information
* Viewing constituency information
* Viewing eligible candidates
* Participating in elections
* Casting a vote
* Viewing election results after publication

---

## Permissions

### Allowed Actions

✓ Activate Account

✓ Login

✓ Logout

✓ View Profile

✓ View Constituency

✓ View Eligible Candidates

✓ View Participation Status

✓ Cast Vote

✓ View Published Results

---

### Restricted Actions

✗ Create Elections

✗ Open Elections

✗ Close Elections

✗ Publish Results

✗ Manage Candidates

✗ Manage Constituencies

✗ Manage Voters

✗ Access Audit Logs

✗ View Other Voter Information

✗ Modify Submitted Votes

---

## Security Restrictions

A voter:

* May vote only once per election
* May vote only within their constituency
* Cannot access administrative APIs
* Cannot modify stored votes
* Cannot view vote ownership data

---

# Voter Functional Scope

The voter participates in the following modules:

## Authentication Module

Capabilities:

* Account Activation
* Login
* Logout

---

## Profile Module

Capabilities:

* View Profile
* View Constituency

---

## Candidate Module

Capabilities:

* View Eligible Candidates

---

## Participation Module

Capabilities:

* View Voting Status

---

## Voting Module

Capabilities:

* Cast Vote

---

## Results Module

Capabilities:

* View Published Results

---

# Voter Journey

## Account Activation

Enter Aadhaar

↓

Enter Voter ID

↓

Verify Linkage

↓

Create Password

↓

Activate Account

---

## Authentication

Login

↓

Receive JWT

↓

Access Protected Resources

---

## Voting Journey

View Profile

↓

Fetch Constituency

↓

Retrieve Eligible Candidates

↓

Select Candidate

↓

Submit Vote

↓

Participation Updated

↓

Vote Confirmation

---

## Result Viewing Journey

Election Published

↓

View Results

↓

View Winner

↓

View Rankings

↓

View Vote Statistics

---

# User Type 2: Election Administrator

## Description

An administrator manages and supervises the election process.

Administrators have full access to election management functions but are not permitted to participate as voters within the system.

---

## Responsibilities

Administrators are responsible for:

* Election Setup
* Constituency Management
* Candidate Management
* Voter Management
* Election Monitoring
* Result Publication
* Audit Monitoring

---

## Permissions

### Allowed Actions

✓ Login

✓ Logout

✓ Create Elections

✓ Open Elections

✓ Close Elections

✓ Create Constituencies

✓ Add Candidates

✓ Import Voters

✓ Manage Voter Records

✓ Publish Results

✓ View Reports

✓ View Audit Logs

✓ Monitor Election Activity

---

### Restricted Actions

✗ Cast Vote

✗ Modify Submitted Votes

✗ Alter Historical Results

---

# Administrator Functional Scope

Administrators participate in the following modules:

## Election Module

Capabilities:

* Create Elections
* Open Elections
* Close Elections

---

## Constituency Module

Capabilities:

* Create Constituencies

---

## Candidate Module

Capabilities:

* Add Candidates
* Manage Candidate Records

---

## Voter Module

Capabilities:

* Import Voters
* Manage Voter Records

---

## Result Module

Capabilities:

* Generate Results
* Publish Results

---

## Audit Module

Capabilities:

* View Audit Logs
* Review Security Events

---

## Reporting Module

Capabilities:

* View Turnout Statistics
* Generate Reports

---

# Administrator Journey

Login

↓

Create Election

↓

Create Constituencies

↓

Register Candidates

↓

Import Voters

↓

Open Election

↓

Monitor Voting Activity

↓

Close Election

↓

Generate Results

↓

Publish Results

↓

Monitor Reports

---

# User Action Matrix

| Action                    | Voter | Admin |
| ------------------------- | ----- | ----- |
| Activate Account          | ✅     | ❌     |
| Login                     | ✅     | ✅     |
| Logout                    | ✅     | ✅     |
| View Profile              | ✅     | ❌     |
| View Constituency         | ✅     | ✅     |
| View Candidates           | ✅     | ✅     |
| View Participation Status | ✅     | ❌     |
| Cast Vote                 | ✅     | ❌     |
| Create Election           | ❌     | ✅     |
| Open Election             | ❌     | ✅     |
| Close Election            | ❌     | ✅     |
| Create Constituency       | ❌     | ✅     |
| Add Candidate             | ❌     | ✅     |
| Create Voter Record       | ❌     | ✅     |
| Publish Results           | ❌     | ✅     |
| View Audit Logs           | ❌     | ✅     |
| View Reports              | ❌     | ✅     |
| View Results              | ✅     | ✅     |

---

# Role Mapping

The application uses Spring Security Role-Based Access Control (RBAC).

---

## ROLE_VOTER

Permissions:

* Profile Access
* Candidate Access
* Participation Access
* Voting Access
* Result Access

Denied:

* All Administrative Functions

---

## ROLE_ADMIN

Permissions:

* Election Management
* Constituency Management
* Candidate Management
* Voter Management
* Audit Access
* Reporting Access
* Result Publication

Denied:

* Vote Casting

---

# Functional Requirements Ownership

## Voter-Owned Functions

Authentication

* Activate Account
* Login
* Logout

Voting

* View Candidates
* Cast Vote

Results

* View Published Results

---

## Administrator-Owned Functions

Election Administration

* Create Election
* Open Election
* Close Election

Management

* Manage Candidates
* Manage Constituencies
* Manage Voters

Monitoring

* View Audit Logs
* Generate Reports

Results

* Publish Results

---

# Security Responsibilities

## Voter Security Rules

* One vote per election
* Constituency-restricted voting
* JWT authentication required
* No administrative access

---

## Administrator Security Rules

* Administrative endpoints require ROLE_ADMIN
* Administrative actions must be audited
* Result publication must be authorized

---

# User Design Principles

The user model follows:

1. Least Privilege Access
2. Role Separation
3. Accountability
4. Security by Default
5. Clear Functional Ownership

---

# Final User Architecture

VOTER

↓

Authentication

↓

Candidate Access

↓

Vote Casting

↓

Result Viewing

---

ADMIN

↓

Election Management

↓

Voter Management

↓

Candidate Management

↓

Monitoring

↓

Result Publication

---

# User Module Summary

User Types:

* Voter
* Administrator

Authorization Model:

* ROLE_VOTER
* ROLE_ADMIN

Security Model:

* RBAC
* JWT Authentication
* Spring Security

Status:

Approved for Implementation

Ready for Frontend and Backend Development: Yes
