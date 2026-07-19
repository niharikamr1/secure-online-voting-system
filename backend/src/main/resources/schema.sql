





-- =============================================================================
-- Secure Online Voting System — Database Schema
-- =============================================================================
-- Source of Truth : docs/03_DATABASE_DESIGN.md
-- Database        : PostgreSQL 17
-- Normalization   : Third Normal Form (3NF)
-- PK Strategy     : BIGSERIAL for all surrogate keys
--                   VARCHAR(20) for voter_id only — government-assigned natural
--                   key used as login credential (e.g. VOT123456); making it
--                   BIGSERIAL would break the API login contract.
-- FK Strategy     : BIGINT referencing BIGSERIAL PKs
--                   VARCHAR(20) referencing voter_id
-- =============================================================================


-- =============================================================================
-- DROP (reverse dependency order — safe re-run)
-- =============================================================================

DROP TABLE IF EXISTS auditlog                    CASCADE;
DROP TABLE IF EXISTS electionresult              CASCADE;
DROP TABLE IF EXISTS voterelectionparticipation  CASCADE;
DROP TABLE IF EXISTS vote                        CASCADE;
DROP TABLE IF EXISTS candidate                   CASCADE;
DROP TABLE IF EXISTS voter                       CASCADE;
DROP TABLE IF EXISTS admin                       CASCADE;
DROP TABLE IF EXISTS constituency                CASCADE;
DROP TABLE IF EXISTS election                    CASCADE;


-- =============================================================================
-- TABLE: election
-- =============================================================================

CREATE TABLE election (
    election_id   BIGSERIAL    PRIMARY KEY,
    election_name VARCHAR(255) NOT NULL,
    start_time    TIMESTAMP    NOT NULL,
    end_time      TIMESTAMP    NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'DRAFT',
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_election_status
        CHECK (status IN ('DRAFT', 'ACTIVE', 'CLOSED', 'PUBLISHED')),

    CONSTRAINT chk_election_time
        CHECK (end_time > start_time)
);


-- =============================================================================
-- TABLE: constituency
-- =============================================================================

CREATE TABLE constituency (
    constituency_id   BIGSERIAL    PRIMARY KEY,
    constituency_name VARCHAR(255) NOT NULL,
    state             VARCHAR(100) NOT NULL,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_constituency_name_state
        UNIQUE (constituency_name, state)
);


-- =============================================================================
-- TABLE: admin
-- =============================================================================

CREATE TABLE admin (
    admin_id      BIGSERIAL    PRIMARY KEY,
    username      VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_admin_username
        UNIQUE (username),

    CONSTRAINT chk_admin_role
        CHECK (role IN ('SUPER_ADMIN', 'ADMIN'))
);


-- =============================================================================
-- TABLE: voter
-- voter_id is the government-assigned Voter ID card number (e.g. VOT123456).
-- It is the natural business key and the login credential — not auto-generated.
-- password_hash is NULL until the voter activates their account.
-- =============================================================================

CREATE TABLE voter (
    voter_id              VARCHAR(20)  PRIMARY KEY,
    aadhaar_hash          VARCHAR(64)  NOT NULL,
    full_name             VARCHAR(255) NOT NULL,
    email                 VARCHAR(255) NOT NULL,
    password_hash         VARCHAR(255),
    constituency_id       BIGINT       NOT NULL,
    is_activated          BOOLEAN      NOT NULL DEFAULT FALSE,
    failed_login_attempts INTEGER      NOT NULL DEFAULT 0,
    account_locked_until  TIMESTAMP,
    created_at            TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_voter_aadhaar_hash
        UNIQUE (aadhaar_hash),

    CONSTRAINT uq_voter_email
        UNIQUE (email),

    CONSTRAINT fk_voter_constituency
        FOREIGN KEY (constituency_id) REFERENCES constituency (constituency_id)
);


-- =============================================================================
-- TABLE: candidate
-- =============================================================================

CREATE TABLE candidate (
    candidate_id    BIGSERIAL    PRIMARY KEY,
    candidate_name  VARCHAR(255) NOT NULL,
    party_name      VARCHAR(255) NOT NULL,
    constituency_id BIGINT       NOT NULL,
    election_id     BIGINT       NOT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_candidate_election
        UNIQUE (candidate_name, election_id, constituency_id),

    CONSTRAINT fk_candidate_constituency
        FOREIGN KEY (constituency_id) REFERENCES constituency (constituency_id),

    CONSTRAINT fk_candidate_election
        FOREIGN KEY (election_id) REFERENCES election (election_id)
);


-- =============================================================================
-- TABLE: vote
-- CRITICAL SECURITY RULE: No voter identity may ever be stored in this table.
-- voter_id, aadhaar, and email must NEVER appear here.
-- Vote anonymity is preserved by design.
-- =============================================================================

CREATE TABLE vote (
    vote_id         BIGSERIAL PRIMARY KEY,
    candidate_id    BIGINT    NOT NULL,
    election_id     BIGINT    NOT NULL,
    constituency_id BIGINT    NOT NULL,
    timestamp       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_vote_candidate
        FOREIGN KEY (candidate_id) REFERENCES candidate (candidate_id),

    CONSTRAINT fk_vote_election
        FOREIGN KEY (election_id) REFERENCES election (election_id),

    CONSTRAINT fk_vote_constituency
        FOREIGN KEY (constituency_id) REFERENCES constituency (constituency_id)
);


-- =============================================================================
-- TABLE: voterelectionparticipation
-- UNIQUE(voter_id, election_id) is the database-level guard for
-- one-person-one-vote. This constraint must never be removed.
-- =============================================================================

CREATE TABLE voterelectionparticipation (
    participation_id BIGSERIAL   PRIMARY KEY,
    voter_id         VARCHAR(20) NOT NULL,
    election_id      BIGINT      NOT NULL,
    has_voted        BOOLEAN     NOT NULL DEFAULT FALSE,
    voted_at         TIMESTAMP,
    created_at       TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_participation
        UNIQUE (voter_id, election_id),

    CONSTRAINT fk_participation_voter
        FOREIGN KEY (voter_id) REFERENCES voter (voter_id),

    CONSTRAINT fk_participation_election
        FOREIGN KEY (election_id) REFERENCES election (election_id)
);


-- =============================================================================
-- TABLE: electionresult
-- Populated only after election status transitions to CLOSED and
-- results are published via the admin publish endpoint.
-- =============================================================================

CREATE TABLE electionresult (
    result_id    BIGSERIAL PRIMARY KEY,
    election_id  BIGINT    NOT NULL,
    candidate_id BIGINT    NOT NULL,
    vote_count   INTEGER   NOT NULL DEFAULT 0,
    rank         INTEGER   NOT NULL,
    published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT uq_result_candidate
        UNIQUE (election_id, candidate_id),

    CONSTRAINT fk_result_election
        FOREIGN KEY (election_id) REFERENCES election (election_id),

    CONSTRAINT fk_result_candidate
        FOREIGN KEY (candidate_id) REFERENCES candidate (candidate_id)
);


-- =============================================================================
-- TABLE: auditlog
-- actor_id is a loose string reference — intentionally NOT a FK — because
-- actor_type can be VOTER, ADMIN, or SYSTEM, each from a different table.
-- For VOTER: actor_id = voter_id (VARCHAR)
-- For ADMIN: actor_id = admin_id (cast to VARCHAR)
-- For SYSTEM: actor_id = 'SYSTEM'
-- ip_address supports both IPv4 (max 15 chars) and IPv6 (max 39 chars).
-- =============================================================================

CREATE TABLE auditlog (
    log_id     BIGSERIAL   PRIMARY KEY,
    actor_type VARCHAR(10) NOT NULL,
    actor_id   VARCHAR(50) NOT NULL,
    action     VARCHAR(50) NOT NULL,
    ip_address VARCHAR(45),
    created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_actor_type
        CHECK (actor_type IN ('VOTER', 'ADMIN', 'SYSTEM')),

    CONSTRAINT chk_audit_action
        CHECK (action IN (
            'LOGIN_SUCCESS',
            'LOGIN_FAILED',
            'ACCOUNT_ACTIVATED',
            'ACCOUNT_LOCKED',
            'LOGOUT',
            'VOTE_CAST',
            'ELECTION_CREATED',
            'ELECTION_OPENED',
            'ELECTION_CLOSED',
            'RESULTS_PUBLISHED'
        ))
);


-- =============================================================================
-- INDEXES
-- =============================================================================

-- election
CREATE INDEX idx_election_status
    ON election (status);

-- constituency
CREATE INDEX idx_constituency_name
    ON constituency (constituency_name);

-- voter
CREATE INDEX idx_voter_constituency
    ON voter (constituency_id);

-- candidate
CREATE INDEX idx_candidate_election
    ON candidate (election_id);

CREATE INDEX idx_candidate_constituency
    ON candidate (constituency_id);

-- vote
CREATE INDEX idx_vote_candidate
    ON vote (candidate_id);

CREATE INDEX idx_vote_election
    ON vote (election_id);

CREATE INDEX idx_vote_timestamp
    ON vote (timestamp);

-- voterelectionparticipation
CREATE INDEX idx_participation_election
    ON voterelectionparticipation (election_id);

-- electionresult
CREATE INDEX idx_result_election
    ON electionresult (election_id);

CREATE INDEX idx_result_candidate
    ON electionresult (candidate_id);

-- auditlog
CREATE INDEX idx_audit_action
    ON auditlog (action);

CREATE INDEX idx_audit_created_at
    ON auditlog (created_at);


