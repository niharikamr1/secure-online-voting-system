# 05_AUTHENTICATION_AUTHORIZATION.md

# Secure Online Voting System

## Authentication & Authorization Specification (Finalized MVP v1)

---

# Document Information

| Property            | Value                                        |
| ------------------- | -------------------------------------------- |
| Document Name       | Authentication & Authorization Specification |
| Project             | Secure Online Voting System                  |
| Version             | MVP v1                                       |
| Status              | Approved for Implementation                  |
| Authentication Type | JWT-Based Authentication                     |
| Authorization Model | Role-Based Access Control (RBAC)             |
| Password Hashing    | BCrypt                                       |
| Framework           | Spring Security                              |

---

# Purpose

This document defines the finalized authentication and authorization architecture for the Secure Online Voting System.

It serves as the authoritative reference for:

* Account Activation
* Login
* Logout
* JWT Authentication
* Password Security
* Role-Based Access Control
* Account Locking
* Audit Logging

This design is frozen and approved for implementation.

No alternative authentication mechanisms may be introduced without architectural approval.

---

# Authentication Overview

The system uses:

* Aadhaar–Voter ID Verification (during first-time activation)
* Voter ID + Password Login
* JWT Authentication
* BCrypt Password Hashing
* Spring Security

Authentication is required before accessing protected resources.

---

# User Types

The system supports two authenticated user types:

## VOTER

Represents a registered and eligible voter.

Permissions:

* View Profile
* View Constituency
* View Candidates
* Cast Vote
* View Results

Restrictions:

* Cannot manage elections
* Cannot manage candidates
* Cannot access audit logs
* Cannot publish results

---

## ADMIN

Represents an election administrator.

Permissions:

* Create Elections
* Create Constituencies
* Manage Candidates
* Manage Voters
* Open Elections
* Close Elections
* Publish Results
* View Reports
* View Audit Logs

Restrictions:

* Cannot cast votes
* Cannot modify submitted votes

---

# Role Definitions

Spring Security Roles:

ROLE_VOTER

ROLE_ADMIN

These roles are embedded inside JWT tokens and used for endpoint authorization.

---

# Account Activation Flow

## Purpose

Allow an eligible voter to activate their account for the first time.

Activation occurs only once.

---

## Activation Workflow

Enter Aadhaar Number

↓

Enter Voter ID

↓

Validate Aadhaar

↓

Validate Voter ID

↓

Verify Aadhaar–Voter Linkage

↓

Create Password

↓

Store BCrypt Password Hash

↓

Mark Account Activated

↓

Activation Successful

---

## Activation Rules

The following conditions must be satisfied:

* Aadhaar record exists
* Voter record exists
* Aadhaar and Voter ID belong to the same voter
* Account is not already activated
* Password satisfies policy requirements

---

## Activation Result

System updates:

* password_hash
* is_activated = TRUE

Audit Event:

ACCOUNT_ACTIVATED

---

# Login Flow

## Authentication Method

Username = Voter ID (for voters)

Username = Admin Username (for administrators)

Password = User-created password

---

## Login Workflow

Enter Username

↓

Enter Password

↓

Verify User Exists

↓

Verify Account Status

↓

Verify BCrypt Password

↓

Generate JWT Token

↓

Access Granted

---

## Login Validation Rules

### Voter Login

* Account must exist
* Account must be activated
* Account must not be locked
* Password must match BCrypt hash

### Admin Login

* Account must exist
* Password must match BCrypt hash

---

## Login Success

System generates:

JWT Access Token

Contains:

* userId
* role
* issuedAt
* expirationTime

Audit Event:

LOGIN_SUCCESS

---

## Login Failure

Audit Event:

LOGIN_FAILED

Returned Error:

INVALID_CREDENTIALS

---

# JWT Session Strategy

## Authentication Model

Stateless Authentication

The server does not maintain session state.

---

## JWT Purpose

JWT is used to:

* Identify users
* Authenticate requests
* Carry authorization information

---

## Token Expiration

30 Minutes

Value:

1800 Seconds

---

## Protected Request Flow

User Login

↓

JWT Generated

↓

JWT Returned To Client

↓

Client Sends:

Authorization: Bearer <TOKEN>

↓

Spring Security Validates Token

↓

Access Granted

---

## JWT Claims

Minimum Claims:

* subject
* role
* issuedAt
* expirationTime

No sensitive information should be stored inside JWT.

---

# Logout Strategy

## Authentication Model

Stateless JWT

---

## Logout Behavior

JWT tokens are not invalidated server-side.

Logout performs:

* Client token removal
* Audit log creation

---

## Logout Workflow

Authenticated User

↓

Logout Request

↓

Create Audit Log

↓

Logout Successful

---

## Audit Event

LOGOUT

---

# Password Security

## Password Storage Policy

Passwords must NEVER be stored in plain text.

---

## Password Hashing Algorithm

BCrypt

---

## BCrypt Responsibilities

* Password Hash Generation
* Password Verification
* Salt Management

---

## Storage Rule

Store:

password_hash

Never Store:

* plain password
* decrypted password

---

# Password Policy

All passwords must satisfy:

Minimum Length:

8 Characters

Must Contain:

* One Uppercase Letter
* One Lowercase Letter
* One Number
* One Special Character

---

## Valid Example

Vote@2026

---

## Invalid Examples

vote2026

Reason:

Missing uppercase and special character

---

# Account Locking Policy

## Purpose

Prevent brute-force login attempts.

---

## Locking Threshold

5 Consecutive Failed Login Attempts

---

## Lock Duration

15 Minutes

---

## Workflow

Failed Login

↓

Increment failed_login_attempts

↓

Attempts >= 5

↓

Account Locked

↓

account_locked_until populated

↓

Access Denied

---

## Unlock Process

Automatic Unlock

After:

15 Minutes

---

## Audit Event

ACCOUNT_LOCKED

---

# Authorization Model

Authorization is enforced using:

Spring Security

Role-Based Access Control (RBAC)

---

# RBAC Overview

Every authenticated user receives a role.

Roles determine access to system resources.

---

## Voter Access

ROLE_VOTER

Allowed:

* Profile APIs
* Candidate APIs
* Participation APIs
* Voting APIs
* Result APIs

Denied:

* All /admin/* endpoints

---

## Admin Access

ROLE_ADMIN

Allowed:

* Election Management APIs
* Constituency Management APIs
* Candidate Management APIs
* Voter Management APIs
* Result Publication APIs
* Audit APIs
* Reporting APIs

Denied:

* Vote Casting APIs

---

# Endpoint Protection Policy

Public Endpoints

Accessible without authentication:

* POST /api/v1/auth/activate-account
* POST /api/v1/auth/login

---

## Voter Endpoints

Require:

ROLE_VOTER

Examples:

* /api/v1/voter/*
* /api/v1/votes
* /api/v1/results/*

---

## Admin Endpoints

Require:

ROLE_ADMIN

Examples:

* /api/v1/admin/*

---

# Audit Logging Requirements

The following events must be recorded:

* LOGIN_SUCCESS
* LOGIN_FAILED
* ACCOUNT_ACTIVATED
* ACCOUNT_LOCKED
* LOGOUT
* VOTE_CAST

Audit logging is mandatory for all security-sensitive operations.

---

# Security Principles

## Principle 1

Least Privilege Access

Users receive only the permissions necessary for their role.

---

## Principle 2

Strong Authentication

Identity must be verified before access is granted.

---

## Principle 3

Password Protection

Passwords are protected using BCrypt hashing.

---

## Principle 4

Stateless Security

JWT tokens eliminate server-side session storage.

---

## Principle 5

Auditability

All security-critical actions must be logged.

---

# Final Authentication Architecture

Account Activation

↓

Password Creation

↓

BCrypt Hash Storage

↓

Login

↓

Credential Verification

↓

JWT Generation

↓

Role Assignment

↓

Protected Resource Access

↓

Audit Logging

---

# Authentication Summary

Authentication:

* Aadhaar–Voter ID Verification
* Voter ID + Password Login
* JWT Authentication

Authorization:

* Role-Based Access Control (RBAC)

Security:

* BCrypt Password Hashing
* Account Locking
* Audit Logging

Roles:

* ROLE_VOTER
* ROLE_ADMIN

Framework:

* Spring Security

Status:

Approved for Implementation

Ready for Spring Security Development: Yes
