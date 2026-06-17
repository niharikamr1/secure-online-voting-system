# 08_API_CATALOG.md

# Secure Online Voting System

## API Endpoint Catalog Specification (Finalized MVP v1)

---

# Document Information

| Property               | Value                           |
| ---------------------- | ------------------------------- |
| Document Name          | API Endpoint Catalog            |
| Project                | Secure Online Voting System     |
| Version                | MVP v1                          |
| Status                 | Approved for Implementation     |
| Architecture Style     | REST API                        |
| Authentication         | JWT                             |
| Authorization          | Spring Security RBAC            |
| Database Compatibility | Database Design Freeze (MVP v2) |

---

# Purpose

This document defines all approved REST APIs for the Secure Online Voting System.

It serves as the authoritative reference for:

* Spring Boot Controller Development
* Service Layer Development
* React Frontend Integration
* API Testing
* Security Enforcement
* Validation Rules

No additional APIs may be introduced without architectural approval.

---

# API Standards

## Base URL

```http
/api/v1
```

---

## Content Type

Request

```http
Content-Type: application/json
```

Response

```http
Content-Type: application/json
```

---

## Authentication Header

Protected endpoints require:

```http
Authorization: Bearer <JWT_TOKEN>
```

---

# Standard Response Structure

## Success Response

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

---

## Error Response

```json
{
  "success": false,
  "message": "Validation failed",
  "errorCode": "ERROR_CODE",
  "timestamp": "2026-05-10T12:30:00Z"
}
```

---

# HTTP Status Codes

| Code | Meaning               |
| ---- | --------------------- |
| 200  | Success               |
| 201  | Resource Created      |
| 204  | No Content            |
| 400  | Bad Request           |
| 401  | Unauthorized          |
| 403  | Forbidden             |
| 404  | Resource Not Found    |
| 409  | Conflict              |
| 422  | Validation Failure    |
| 500  | Internal Server Error |

---

# AUTHENTICATION MODULE

## 1. Activate Account

### Purpose

First-time voter account activation.

### Endpoint

```http
POST /api/v1/auth/activate-account
```

### Access

Public

### Request

```json
{
  "aadhaarNumber": "123456789012",
  "voterId": "VOT123456",
  "password": "Vote@2026",
  "confirmPassword": "Vote@2026"
}
```

### Validation Rules

* Aadhaar record exists
* Voter record exists
* Aadhaar and Voter ID belong to same voter
* Account not already activated
* Password policy satisfied
* Passwords match

### Success Response

```json
{
  "success": true,
  "message": "Account activated successfully"
}
```

### Error Codes

* AADHAAR_NOT_FOUND
* VOTER_NOT_FOUND
* AADHAAR_VOTER_MISMATCH
* ACCOUNT_ALREADY_ACTIVATED
* PASSWORD_POLICY_FAILED
* PASSWORD_MISMATCH

---

## 2. Login

### Purpose

Authenticate voter or administrator.

### Endpoint

```http
POST /api/v1/auth/login
```

### Access

Public

### Request

```json
{
  "userType": "VOTER",
  "username": "VOT123456",
  "password": "Vote@2026"
}
```

Administrator Login:

```json
{
  "userType": "ADMIN",
  "username": "admin01",
  "password": "Admin@2026"
}
```

### Validation Rules

* userType must be VOTER or ADMIN
* User exists
* Account activated (VOTER)
* Account not locked
* Password matches BCrypt hash

### Success Response

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "jwt-token",
    "role": "ROLE_VOTER",
    "expiresIn": 1800
  }
}
```

### Error Codes

* INVALID_CREDENTIALS
* ACCOUNT_LOCKED
* ACCOUNT_NOT_ACTIVATED
* INVALID_USER_TYPE

---

## 3. Logout

### Endpoint

```http
POST /api/v1/auth/logout
```

### Access

ROLE_VOTER

ROLE_ADMIN

### Request

No Request Body

### System Behavior

* Create logout audit log
* JWT remains valid until expiry
* Client removes token

### Success Response

```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

# VOTER MODULE

## 4. Get My Profile

### Endpoint

```http
GET /api/v1/voter/profile
```

### Access

ROLE_VOTER

### Response

```json
{
  "success": true,
  "data": {
    "voterId": "VOT123456",
    "fullName": "John Doe",
    "email": "john@example.com",
    "constituency": "Mumbai North",
    "isActivated": true
  }
}
```

### Error Codes

* UNAUTHORIZED
* VOTER_NOT_FOUND

---

## 5. Get Participation Status

### Endpoint

```http
GET /api/v1/voter/participation/{electionId}
```

### Access

ROLE_VOTER

### Response

```json
{
  "success": true,
  "data": {
    "electionId": 1,
    "hasVoted": false,
    "votedAt": null
  }
}
```

### Error Codes

* ELECTION_NOT_FOUND
* PARTICIPATION_RECORD_NOT_FOUND

---

# CANDIDATE MODULE
## 6. Get Eligible Candidates

### Purpose

Retrieve candidate information for a specified election.

Behavior varies based on the authenticated user's role.

---

### Endpoint

GET /api/v1/candidates?electionId={id}

---

### Access

ROLE_VOTER

ROLE_ADMIN

---

### Validation Rules

* Election exists
* Election status = ACTIVE (for voter access)

---

### Role-Based Behavior

#### ROLE_VOTER

The system shall:

1. Identify the authenticated voter.
2. Retrieve the voter's constituency.
3. Return only candidates belonging to:

   * the specified election
   * the voter's constituency

Example:

Voter Constituency:

Mumbai North

Returned:

* Candidate A
* Candidate B
* Candidate C

Not Returned:

* Bangalore South Candidates
* Delhi North Candidates

Purpose:

Enforce constituency-based voting eligibility.

---

#### ROLE_ADMIN

The system shall:

1. Retrieve all candidates belonging to the specified election.
2. No constituency filtering shall be applied.

Purpose:

Support election administration, candidate verification, and election monitoring.

---

### Response

{
"success": true,
"data": [
{
"candidateId": 101,
"candidateName": "Candidate A",
"partyName": "Party X"
}
]
}

---

### Error Codes

ELECTION_NOT_FOUND

ELECTION_NOT_ACTIVE

---

# VOTING MODULE

## 7. Cast Vote

### Endpoint

```http
POST /api/v1/votes
```

### Access

ROLE_VOTER

### Request

```json
{
  "electionId": 1,
  "candidateId": 101
}
```

### Validation Rules

* Election exists
* Election ACTIVE
* Candidate exists
* Candidate belongs to voter's constituency
* Participation record exists
* has_voted = FALSE

### Transaction

1. Validate election status
2. Validate participation status
3. Insert vote
4. Update participation record
5. Insert audit log

### Success Response

```json
{
  "success": true,
  "message": "Vote successfully cast"
}
```

### Error Codes

* ELECTION_NOT_ACTIVE
* CANDIDATE_NOT_FOUND
* INVALID_CONSTITUENCY_CANDIDATE
* ALREADY_VOTED
* PARTICIPATION_RECORD_NOT_FOUND

---

# RESULT MODULE

## 8. Get Published Results

### Endpoint

```http
GET /api/v1/results/{electionId}
```

### Access

ROLE_VOTER

ROLE_ADMIN

### Validation Rules

* Election exists
* Results published

### Response

```json
{
  "success": true,
  "data": {
    "winner": "Candidate B",
    "turnout": 78.4,
    "results": [
      {
        "candidateName": "Candidate B",
        "voteCount": 6300,
        "rank": 1
      }
    ]
  }
}
```

### Turnout Formula

```text
Turnout (%) =
(Votes Cast / Eligible Voters) × 100
```

### Error Codes

* ELECTION_NOT_FOUND
* RESULTS_NOT_PUBLISHED

---

# ADMIN MODULE

## 9. Create Election

### Purpose

Create a new election in DRAFT status.

### Endpoint

POST /api/v1/admin/elections

### Access

ROLE_ADMIN

### Request

{
"electionName": "General Election 2026",
"startTime": "2026-05-01T09:00:00",
"endTime": "2026-05-01T18:00:00"
}

### Validation Rules

* electionName required
* electionName cannot be blank
* startTime required
* endTime required
* startTime must be earlier than endTime

### Success Response

{
"success": true,
"message": "Election created successfully",
"data": {
"electionId": 1,
"status": "DRAFT"
}
}

### Error Codes

INVALID_ELECTION_NAME

INVALID_DATE_RANGE

VALIDATION_FAILED

## 10. Open Election

### Purpose

Open an election and allow voting.

### Endpoint

PATCH /api/v1/admin/elections/{electionId}/open

### Access

ROLE_ADMIN

### Request

No Request Body

### Validation Rules

* Election exists
* Election status must be DRAFT

### System Actions

1. Change status to ACTIVE
2. Generate VoterElectionParticipation records
3. Set:

has_voted = FALSE

voted_at = NULL

### Success Response

{
"success": true,
"message": "Election opened successfully"
}

### Error Codes

ELECTION_NOT_FOUND

INVALID_ELECTION_STATE


## 11. Close Election

### Purpose

Close an active election and stop voting.

### Endpoint

PATCH /api/v1/admin/elections/{electionId}/close

### Access

ROLE_ADMIN

### Request

No Request Body

### Validation Rules

* Election exists
* Election status must be ACTIVE

### System Actions

1. Change election status to CLOSED
2. Prevent further vote submissions

### Success Response

{
"success": true,
"message": "Election closed successfully"
}

### Error Codes

ELECTION_NOT_FOUND

INVALID_ELECTION_STATE

## 12. Create Constituency

### Purpose

Create a voting constituency.

### Endpoint

POST /api/v1/admin/constituencies

### Access

ROLE_ADMIN

### Request

{
"constituencyName": "Mumbai North",
"state": "Maharashtra"
}

### Validation Rules

* constituencyName required
* state required
* constituencyName cannot be blank
* state cannot be blank

### Success Response

{
"success": true,
"message": "Constituency created successfully",
"data": {
"constituencyId": 1
}
}

### Error Codes

VALIDATION_FAILED

## 13. Add Candidate

### Purpose

Register a candidate for an election.

### Endpoint

POST /api/v1/admin/candidates

### Access

ROLE_ADMIN

### Request

{
"candidateName": "Candidate A",
"partyName": "Party X",
"constituencyId": 1,
"electionId": 1
}

### Validation Rules

* candidateName required
* partyName required
* constituency exists
* election exists

### Success Response

{
"success": true,
"message": "Candidate added successfully",
"data": {
"candidateId": 101
}
}

### Error Codes

ELECTION_NOT_FOUND

CONSTITUENCY_NOT_FOUND

VALIDATION_FAILED


## 14. Create Voter Record

```http
POST /api/v1/admin/voters
```

ROLE_ADMIN

### Internal Processing

Receive Aadhaar

↓

Generate SHA-256 + Application Salt

↓

Store aadhaar_hash

---

## 15. Publish Results

```http
POST /api/v1/admin/results/publish/{electionId}
```

ROLE_ADMIN

### Validation Rules

* Election exists
* Election CLOSED
* Vote counting completed

### System Action

* Calculate totals
* Generate rankings
* Populate ElectionResult
* Update Election status to PUBLISHED

---

## 16. Get Audit Logs

```http
GET /api/v1/admin/audit-logs
```

ROLE_ADMIN

### Query Parameters

```http
?action=LOGIN_FAILED
&from=2026-01-01
&to=2026-12-31
```

---

## 17. Get Turnout Statistics

```http
GET /api/v1/admin/reports/turnout/{electionId}
```

ROLE_ADMIN

### Response

```json
{
  "success": true,
  "data": {
    "eligibleVoters": 10000,
    "votesCast": 7840,
    "turnoutPercentage": 78.4
  }
}
```

### Turnout Formula

```text
Turnout (%) =
(Votes Cast / Eligible Voters) × 100
```

---

# Security Requirements

## Input Validation

All request payloads must be validated using Bean Validation.

Examples:

* Required fields
* Length checks
* Enum validation
* Email validation
* Password policy validation

---

## Output Sanitization

Responses must never expose:

* password_hash
* aadhaar_hash
* JWT secret
* failed_login_attempts
* account_locked_until
* internal implementation details

---

## Rate Limiting

Sensitive endpoints should support rate limiting:

* Login
* Account Activation
* Vote Submission

---

# Catalog Summary

Authentication APIs: 3

Voter APIs: 2

Candidate APIs: 1

Voting APIs: 1

Result APIs: 1

Administration APIs: 9

Total APIs:

17 Endpoints

Status:

API Catalog Freeze (MVP v1)

Ready for:

* Controller Development
* Service Layer Development
* Integration Testing
* Frontend Integration
