# Secure Online Voting System

A full-stack digital election platform with Aadhaar–Voter ID verification, constituency-based voting, and JWT-secured role-based access for Admins and Voters.

> Academic / portfolio project — simulates identity verification and election workflows. Not intended for production government elections.

## Features

- **Voter verification** — account activation via Aadhaar + Voter ID linkage (Aadhaar stored only as a salted hash, never in plain text)
- **Role-based access** — separate Admin and Voter experiences, enforced via JWT + Spring Security
- **Election lifecycle management** — Draft → Active → Closed → Published, controlled entirely by Admins
- **Constituency-based voting** — voters only see and vote for candidates registered in their own constituency
- **Duplicate vote prevention** — one vote per voter per election, enforced at the database and service layer
- **Anonymous vote storage** — vote records are decoupled from voter identity
- **Result publication** — ranked results are only visible once an election is explicitly published
- **Audit logging** — every authentication and administrative action is recorded
- **Reporting dashboard** — election, voter registration, and constituency-level summaries for Admins

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, Axios, Zod, React Hook Form, Zustand |
| Backend | Spring Boot 3.4.1 (Java 17), Spring Web, Spring Data JPA, Spring Security |
| Database | PostgreSQL |
| Auth | JWT (JJWT), BCrypt password hashing |

## Project Structure

```
secure-online-voting-system/
├── backend/     # Spring Boot REST API
└── frontend/    # React + TypeScript SPA
```

## Prerequisites

- Java 17+
- Maven
- Node.js 18+
- PostgreSQL 14+

## Getting Started

### 1. Database

Create a PostgreSQL database and apply the schema:

```
createdb voting_db
psql -d voting_db -f backend/src/main/resources/schema.sql
```

### 2. Backend

```
cd backend
mvn spring-boot:run
```

Set the following environment variables (or rely on the local-dev defaults in `application.properties`):

| Variable | Purpose |
|---|---|
| `DB_PASSWORD` | PostgreSQL password |
| `JWT_SECRET` | Signing key for JWTs |
| `APP_SALT` | Salt used for Aadhaar hashing |

The API runs on `http://localhost:8080`.

### 3. Frontend

```
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173`.

## Security Measures

### Authentication & Session
- Stateless JWT authentication (`SessionCreationPolicy.STATELESS`) — no server-side session state
- Passwords hashed with BCrypt; never stored or returned in plain text
- Accounts automatically lock after 5 failed login attempts, for a 15-minute cooldown
- JWTs expire after 30 minutes and are validated on every request via a custom `JwtAuthenticationFilter`

### Authorization
- Role-based access control with two roles: `ROLE_ADMIN`, `ROLE_VOTER`
- Every `/api/v1/admin/**` route requires `ROLE_ADMIN`; voter-only routes (`/api/v1/voter/**`, vote casting) require `ROLE_VOTER`
- Unauthenticated/unauthorized requests return `401`/`403` via a dedicated `AuthenticationEntryPoint`/`AccessDeniedHandler` — no stack traces or internal details leaked

### Identity Protection
- Aadhaar numbers are never stored raw — only `SHA-256(aadhaar + application_salt)` is persisted, using a server-side salt that is never exposed via any API
- Account activation cross-checks the submitted Aadhaar hash against the voter's registered hash before allowing password creation

### Vote Secrecy
- The `Vote` record stores only `candidate_id` and `election_id` — no voter identifier exists on the vote itself
- Whether a voter has voted is tracked separately in a `Participation` table (`voter_id` + `has_voted` flag), keeping "did they vote" fully decoupled from "who did they vote for"
- Duplicate voting is blocked at the service layer by checking the participation record before any vote is recorded

### Data Integrity & Reliability
- Vote casting runs inside a single database transaction (validate election → validate participation → insert vote → update participation → write audit log); any failure rolls back the entire operation
- All database access goes through Spring Data JPA repositories with parameterized queries — no raw SQL string concatenation
- Request payloads are validated with Bean Validation (`@Valid`) before reaching business logic

### Auditability
- Every security-relevant action is written to an append-only audit log: login success/failure, account activation, account lockout, logout, vote cast, election created/opened/closed, results published
- Audit log entries never contain passwords, Aadhaar values, or JWT contents

### Transport & Config
- CORS is restricted to explicit allowed origin patterns (configurable per environment) rather than left open
- All secrets (DB password, JWT signing key, Aadhaar salt) are injected via environment variables (`DB_PASSWORD`, `JWT_SECRET`, `APP_SALT`) — `application.properties` only holds non-production fallback defaults for local development
- `/health` is the only unauthenticated endpoint besides login/activation, and returns no sensitive data
