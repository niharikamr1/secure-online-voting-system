package com.voting.exception;

import com.voting.dto.response.ErrorResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.LocalDateTime;

@RestControllerAdvice
public class GlobalExceptionHandler {

    // ── Authentication ────────────────────────────────────────────────────────

    @ExceptionHandler(AccountAlreadyActivatedException.class)
    public ResponseEntity<ErrorResponse> handleAccountAlreadyActivated(
            AccountAlreadyActivatedException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "ACCOUNT_ALREADY_ACTIVATED");
    }

    @ExceptionHandler(AadhaarVoterMismatchException.class)
    public ResponseEntity<ErrorResponse> handleAadhaarVoterMismatch(
            AadhaarVoterMismatchException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "AADHAAR_VOTER_MISMATCH");
    }

    @ExceptionHandler(PasswordPolicyException.class)
    public ResponseEntity<ErrorResponse> handlePasswordPolicy(PasswordPolicyException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "PASSWORD_POLICY_FAILED");
    }

    @ExceptionHandler(PasswordMismatchException.class)
    public ResponseEntity<ErrorResponse> handlePasswordMismatch(PasswordMismatchException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "PASSWORD_MISMATCH");
    }

    @ExceptionHandler(InvalidCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleInvalidCredentials(
            InvalidCredentialsException ex) {
        return build(HttpStatus.UNAUTHORIZED, ex.getMessage(), "INVALID_CREDENTIALS");
    }

    @ExceptionHandler(InvalidUserTypeException.class)
    public ResponseEntity<ErrorResponse> handleInvalidUserType(InvalidUserTypeException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "INVALID_USER_TYPE");
    }

    // ── Voter ─────────────────────────────────────────────────────────────────

    @ExceptionHandler(DuplicateEmailException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateEmail(DuplicateEmailException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "DUPLICATE_EMAIL");
    }

    @ExceptionHandler(DuplicateVoterIdException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateVoterId(DuplicateVoterIdException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "DUPLICATE_VOTER_ID");
    }

    @ExceptionHandler(DuplicateAadhaarException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateAadhaar(DuplicateAadhaarException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "DUPLICATE_AADHAAR");
    }

    @ExceptionHandler(VoterNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleVoterNotFound(VoterNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), "VOTER_NOT_FOUND");
    }

    @ExceptionHandler(AccountNotActivatedException.class)
    public ResponseEntity<ErrorResponse> handleAccountNotActivated(
            AccountNotActivatedException ex) {
        return build(HttpStatus.FORBIDDEN, ex.getMessage(), "ACCOUNT_NOT_ACTIVATED");
    }

    @ExceptionHandler(AccountLockedException.class)
    public ResponseEntity<ErrorResponse> handleAccountLocked(AccountLockedException ex) {
        return build(HttpStatus.LOCKED, ex.getMessage(), "ACCOUNT_LOCKED");
    }

    @ExceptionHandler(ElectionNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleElectionNotFound(ElectionNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), "ELECTION_NOT_FOUND");
    }

    @ExceptionHandler(ParticipationRecordNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleParticipationRecordNotFound(
            ParticipationRecordNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), "PARTICIPATION_RECORD_NOT_FOUND");
    }

    // ── Admin ─────────────────────────────────────────────────────────────────

    @ExceptionHandler(DuplicateCandidateException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateCandidate(DuplicateCandidateException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "DUPLICATE_CANDIDATE");
    }

    @ExceptionHandler(CandidateHasVotesException.class)
    public ResponseEntity<ErrorResponse> handleCandidateHasVotes(CandidateHasVotesException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "CANDIDATE_HAS_VOTES");
    }

    @ExceptionHandler(DuplicateConstituencyException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateConstituency(
            DuplicateConstituencyException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "DUPLICATE_CONSTITUENCY");
    }

    @ExceptionHandler(ConstituencyNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleConstituencyNotFound(
            ConstituencyNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), "CONSTITUENCY_NOT_FOUND");
    }

    @ExceptionHandler(InvalidElectionStatusException.class)
    public ResponseEntity<ErrorResponse> handleInvalidElectionStatus(
            InvalidElectionStatusException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "INVALID_ELECTION_STATE");
    }

    @ExceptionHandler(DuplicateElectionException.class)
    public ResponseEntity<ErrorResponse> handleDuplicateElection(DuplicateElectionException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "DUPLICATE_ELECTION");
    }

    @ExceptionHandler(InvalidDateRangeException.class)
    public ResponseEntity<ErrorResponse> handleInvalidDateRange(
            InvalidDateRangeException ex) {
        return build(HttpStatus.BAD_REQUEST, ex.getMessage(), "INVALID_DATE_RANGE");
    }

    // ── Results ──────────────────────────────────────────────────────────────

    @ExceptionHandler(NoCandidatesFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoCandidatesFound(NoCandidatesFoundException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "NO_CANDIDATES_FOUND");
    }

    // ── Voting ───────────────────────────────────────────────────────────────

    @ExceptionHandler(CandidateNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleCandidateNotFound(CandidateNotFoundException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), "CANDIDATE_NOT_FOUND");
    }

    @ExceptionHandler(AlreadyVotedException.class)
    public ResponseEntity<ErrorResponse> handleAlreadyVoted(AlreadyVotedException ex) {
        return build(HttpStatus.CONFLICT, ex.getMessage(), "ALREADY_VOTED");
    }

    @ExceptionHandler(InvalidConstituencyCandidateException.class)
    public ResponseEntity<ErrorResponse> handleInvalidConstituencyCandidate(
            InvalidConstituencyCandidateException ex) {
        return build(HttpStatus.UNPROCESSABLE_ENTITY, ex.getMessage(),
                "INVALID_CONSTITUENCY_CANDIDATE");
    }

    // ── Results ──────────────────────────────────────────────────────────────

    @ExceptionHandler(ResultsNotPublishedException.class)
    public ResponseEntity<ErrorResponse> handleResultsNotPublished(
            ResultsNotPublishedException ex) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), "RESULTS_NOT_PUBLISHED");
    }

    // ── Framework ─────────────────────────────────────────────────────────────

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResourceFound(NoResourceFoundException ex) {
        return build(HttpStatus.NOT_FOUND, "The requested endpoint does not exist",
                "ENDPOINT_NOT_FOUND");
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException ex) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(fe -> fe.getField() + " " + fe.getDefaultMessage())
                .orElse("Validation failed");
        return build(HttpStatus.BAD_REQUEST, message, "VALIDATION_FAILED");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneral(Exception ex) {

        ex.printStackTrace();

        return build(HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected error occurred",
                "INTERNAL_ERROR");
    }

    // ── Helper ────────────────────────────────────────────────────────────────

    private ResponseEntity<ErrorResponse> build(
            HttpStatus status, String message, String errorCode) {
        ErrorResponse body = ErrorResponse.builder()
                .success(false)
                .message(message)
                .errorCode(errorCode)
                .timestamp(LocalDateTime.now().toString())
                .build();
        return ResponseEntity.status(status).body(body);
    }
}
