# 07_WORKFLOW_SPECIFICATION.md

# Secure Online Voting System

## Functional Workflow Specification (Finalized MVP v1)

---

# Document Information

| Property      | Value                       |
| ------------- | --------------------------- |
| Document Name | Workflow Specification      |
| Project       | Secure Online Voting System |
| Version       | MVP v1                      |
| Status        | Approved for Implementation |

---

# Purpose

This document defines the finalized business workflows of the Secure Online Voting System.

It serves as the authoritative reference for:

* Business Logic Implementation
* API Behavior
* Service Layer Design
* Frontend Screen Flow
* Validation Rules
* User Journey Design

All workflows documented here are approved for implementation and must remain consistent with the Database Design, Authentication Specification, User Module, and API Catalog.

---

# Workflow Design Principles

The workflow architecture follows the following principles:

* One Person = One Vote
* Vote Secrecy
* Constituency-Based Eligibility
* Strong Authentication
* Transactional Consistency
* Auditability
* Transparency of Results
* Data Integrity through ACID Transactions
* Secure Election Administration

---

# Workflow 1: Voter Verification

## Objective

Verify the legitimacy of a voter before granting access to election services.

---

## Workflow

Voter

↓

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

Verification Successful

---

## Business Rules

* Aadhaar record must exist.
* Voter ID must exist.
* Aadhaar and Voter ID must belong to the same voter.
* Voter account must not already be activated.
* Password policy must be satisfied during activation.

---

## Success Output

Verified Voter

---

## Failure Scenarios

* Invalid Aadhaar Number
* Invalid Voter ID
* Aadhaar–Voter Mismatch
* Account Already Activated

---

# Workflow 2: Constituency Validation

## Objective

Ensure voters can only view and vote for candidates belonging to their constituency.

---

## Workflow

Verified Voter

↓

Fetch Constituency

↓

Retrieve Candidates

↓

Filter Candidates by Constituency

↓

Display Eligible Candidates

---

## Example

Voter Constituency:

Mumbai North

Visible Candidates:

* Candidate A
* Candidate B
* Candidate C

Hidden Candidates:

* Bangalore South Candidates
* Delhi North Candidates

---

## Business Rules

* Candidate list must be filtered by constituency.
* Cross-constituency voting is prohibited.
* Constituency assignment originates from voter records.

---

## Output

Eligible Candidate List

---

# Workflow 3: Vote Casting

## Objective

Allow a voter to cast exactly one vote during an active election.

---

## Workflow

Select Candidate

↓

Verify Election Status

↓

Retrieve Participation Record

↓

Check has_voted = FALSE

↓

Validate Candidate Eligibility

↓

Record Vote

↓

Update Participation Record

↓

Generate Confirmation

---

## Business Rules

* Election must be ACTIVE.
* Candidate must belong to the voter's constituency.
* Participation record must exist.
* Voter may vote only once per election.
* Vote must be recorded inside a database transaction.

---

## Database Transaction

BEGIN TRANSACTION

1. Verify Election Status = ACTIVE
2. Retrieve Participation Record
3. Verify has_voted = FALSE
4. Insert Vote
5. Update Participation Record
6. Insert Audit Log

COMMIT

If any step fails:

ROLLBACK

---

## Output

Vote Successfully Cast

---

# Workflow 4: Duplicate Vote Prevention

## Objective

Prevent multiple votes from being submitted by the same voter in a single election.

---

## Workflow

Vote Request

↓

Retrieve Participation Record

↓

Check has_voted

↓

TRUE

↓

Reject Request

---

## Business Rules

* One voter can vote only once per election.
* UNIQUE(voter_id, election_id) must exist.
* Participation records determine voting eligibility.

---

## Output

Already Voted

Access Denied

---

## Security Importance

This workflow is critical for election integrity.

---

# Workflow 5: Vote Counting

## Objective

Calculate final vote totals after the election has closed.

---

## Workflow

Election Closed

↓

Retrieve Votes

↓

Group By Candidate

↓

Count Votes

↓

Generate Rankings

↓

Generate Result Summary

---

## Example

Candidate A = 5,200 Votes

Candidate B = 6,300 Votes

Candidate C = 2,100 Votes

---

## Business Rules

* Counting begins only after election closure.
* Every recorded vote must be counted.
* Vote totals must be auditable.
* Rankings are generated from vote counts.

---

## Output

Election Result Summary

---

# Workflow 6: Result Publication

## Objective

Publish verified election results for public viewing.

---

## Workflow

Admin Closes Election

↓

Execute Result Engine

↓

Calculate Totals

↓

Determine Rankings

↓

Populate ElectionResult Table

↓

Publish Results

↓

Display Public Dashboard

---

## Information Displayed

* Winner
* Candidate Rankings
* Vote Counts
* Vote Percentages
* Voter Turnout

---

## Business Rules

* Election must be CLOSED.
* Vote counting must be completed.
* Results become read-only after publication.

---

## Output

Public Results Dashboard

---

# Workflow 7: Election Setup

## Objective

Prepare an election before voting begins.

---

## Workflow

Admin Login

↓

Create Election

↓

Create Constituencies

↓

Register Candidates

↓

Open Election

---

## System Action During Election Opening

When an election becomes ACTIVE:

Automatically generate VoterElectionParticipation records for all eligible voters.

Initial Values:

has_voted = FALSE

voted_at = NULL

---

## Business Rules

* Election must exist before candidates are assigned.
* Candidates must belong to a constituency.
* Election status changes from DRAFT to ACTIVE.

---

## Output

Election Ready for Voting

---

# Workflow 8: Voter Management

## Objective

Register and prepare eligible voters for election participation.

---

## Workflow

Admin

↓

Import Voter Records

↓

Link Aadhaar and Voter ID

↓

Store Aadhaar Hash

↓

Activate Eligibility

↓

Voter Ready for Account Activation

---

## Business Rules

* Aadhaar hash must be unique.
* Email must be unique.
* Voter ID must be unique.
* Every voter belongs to exactly one constituency.

---

## Output

Eligible Voter Registry

---

# Workflow 9: Monitoring and Audit

## Objective

Provide operational visibility, transparency, and security oversight.

---

## Workflow

Admin

↓

View Audit Logs

↓

Monitor Election Activity

↓

Review Turnout Statistics

↓

Generate Reports

---

## Monitored Events

* LOGIN_SUCCESS
* LOGIN_FAILED
* ACCOUNT_ACTIVATED
* ACCOUNT_LOCKED
* LOGOUT
* VOTE_CAST
* ELECTION_CREATED
* RESULT_PUBLISHED

---

## Output

Operational Reports and Audit Records

---

# End-to-End System Workflow

ADMIN

↓

Election Setup

↓

Voter Management

↓

Voter Verification

↓

Constituency Validation

↓

Vote Casting

↓

Duplicate Vote Prevention

↓

Vote Storage

↓

Vote Counting

↓

Result Publication

↓

Public Dashboard

---

# Workflow Dependency Matrix

| Workflow                  | Depends On              |
| ------------------------- | ----------------------- |
| Voter Verification        | Voter Management        |
| Constituency Validation   | Voter Verification      |
| Vote Casting              | Constituency Validation |
| Duplicate Vote Prevention | Participation Records   |
| Vote Counting             | Election Closure        |
| Result Publication        | Vote Counting           |
| Election Setup            | Admin Authentication    |
| Voter Management          | Admin Authentication    |
| Monitoring & Audit        | Election Activity       |

---

# Expected Outcomes

The workflow architecture ensures:

* Secure voter authentication
* Constituency-based eligibility enforcement
* Duplicate vote prevention
* Anonymous vote storage
* Accurate vote recording
* Reliable vote counting
* Transparent result publication
* Administrative accountability
* Complete auditability
* Consistent election execution

---

# Workflow Summary

Total Voter Workflows:

* 6

Total Administrative Workflows:

* 3

Core Principles:

* One Person = One Vote
* Vote Secrecy
* Auditability
* ACID Transactions
* Role-Based Access Control

Status:

Approved for Implementation

Ready for Service Layer Development: Yes
