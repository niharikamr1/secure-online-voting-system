package com.voting.service;

import com.voting.dto.request.ActivateAccountRequest;
import com.voting.dto.request.LoginRequest;
import com.voting.dto.response.LoginResponse;
import com.voting.entity.Admin;
import com.voting.entity.AuditLog;
import com.voting.entity.Voter;
import com.voting.entity.VoterElectionParticipation;
import com.voting.enums.ElectionStatus;
import com.voting.exception.AccountAlreadyActivatedException;
import com.voting.exception.AccountLockedException;
import com.voting.exception.AccountNotActivatedException;
import com.voting.exception.AadhaarVoterMismatchException;
import com.voting.exception.InvalidCredentialsException;
import com.voting.exception.InvalidUserTypeException;
import com.voting.exception.PasswordMismatchException;
import com.voting.exception.PasswordPolicyException;
import com.voting.exception.VoterNotFoundException;
import com.voting.repository.AdminRepository;
import com.voting.repository.AuditLogRepository;
import com.voting.repository.ElectionRepository;
import com.voting.repository.VoterElectionParticipationRepository;
import com.voting.repository.VoterRepository;
import com.voting.security.JwtTokenProvider;
import com.voting.util.AadhaarHashUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private static final String PASSWORD_POLICY_REGEX =
            "^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d)(?=.*[^A-Za-z\\d\\s]).{8,}$";

    private final VoterRepository voterRepository;
    private final AdminRepository adminRepository;
    private final AuditLogRepository auditLogRepository;
    private final ElectionRepository electionRepository;
    private final VoterElectionParticipationRepository participationRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final String aadhaarSalt;
    private final int maxFailedAttempts;
    private final int lockDurationMinutes;

    public AuthService(VoterRepository voterRepository,
                       AdminRepository adminRepository,
                       AuditLogRepository auditLogRepository,
                       ElectionRepository electionRepository,
                       VoterElectionParticipationRepository participationRepository,
                       BCryptPasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       @Value("${app.aadhaar.salt}") String aadhaarSalt,
                       @Value("${app.auth.max-failed-attempts}") int maxFailedAttempts,
                       @Value("${app.auth.lock-duration-minutes}") int lockDurationMinutes) {
        this.voterRepository = voterRepository;
        this.adminRepository = adminRepository;
        this.auditLogRepository = auditLogRepository;
        this.electionRepository = electionRepository;
        this.participationRepository = participationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.aadhaarSalt = aadhaarSalt;
        this.maxFailedAttempts = maxFailedAttempts;
        this.lockDurationMinutes = lockDurationMinutes;
    }

    @Transactional
    public void activateAccount(ActivateAccountRequest request, String ipAddress) {
        Voter voter = voterRepository.findById(request.getVoterId())
                .orElseThrow(() -> new VoterNotFoundException(
                        "Voter not found: " + request.getVoterId()));

        if (voter.isActivated()) {
            throw new AccountAlreadyActivatedException("Account is already activated");
        }

        String computedHash = AadhaarHashUtil.hash(request.getAadhaarNumber(), aadhaarSalt);
        if (!computedHash.equals(voter.getAadhaarHash())) {
            throw new AadhaarVoterMismatchException("Aadhaar and Voter ID do not match");
        }

        if (!request.getPassword().matches(PASSWORD_POLICY_REGEX)) {
            throw new PasswordPolicyException(
                    "Password must be at least 8 characters and contain an uppercase letter, " +
                    "lowercase letter, digit, and special character");
        }

        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new PasswordMismatchException("Passwords do not match");
        }

        voter.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        voter.setActivated(true);
        voterRepository.save(voter);

        // Enroll voter in any elections that are already ACTIVE
        List<VoterElectionParticipation> participations = electionRepository
                .findByStatus(ElectionStatus.ACTIVE)
                .stream()
                .map(election -> VoterElectionParticipation.builder()
                        .voter(voter)
                        .election(election)
                        .voted(false)
                        .votedAt(null)
                        .build())
                .collect(Collectors.toList());

        if (!participations.isEmpty()) {
            participationRepository.saveAll(participations);
        }

        auditLogRepository.save(AuditLog.builder()
                .actorType("VOTER")
                .actorId(voter.getVoterId())
                .action("ACCOUNT_ACTIVATED")
                .ipAddress(ipAddress)
                .build());
    }

    // Failed-login bookkeeping (attempt counter, lock time, LOGIN_FAILED / ACCOUNT_LOCKED audit rows)
    // is saved before these exceptions are thrown, so they must commit instead of rolling back.
    @Transactional(noRollbackFor = {InvalidCredentialsException.class, AccountLockedException.class})
    public LoginResponse login(LoginRequest request, String ipAddress) {
        if (!"VOTER".equals(request.getUserType()) && !"ADMIN".equals(request.getUserType())) {
            throw new InvalidUserTypeException("Invalid user type: " + request.getUserType());
        }
        if ("VOTER".equals(request.getUserType())) {
            return loginVoter(request, ipAddress);
        }
        return loginAdmin(request, ipAddress);
    }

    @Transactional
    public void logout(String actorId, String actorType, String ipAddress) {
        auditLogRepository.save(AuditLog.builder()
                .actorType(actorType)
                .actorId(actorId)
                .action("LOGOUT")
                .ipAddress(ipAddress)
                .build());
    }

    private LoginResponse loginVoter(LoginRequest request, String ipAddress) {
        Voter voter = voterRepository.findById(request.getUsername())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid credentials"));

        if (!voter.isActivated()) {
            throw new AccountNotActivatedException("Account is not activated");
        }

        if (voter.getAccountLockedUntil() != null) {
            if (voter.getAccountLockedUntil().isAfter(LocalDateTime.now())) {
                throw new AccountLockedException("Account is locked. Try again later.");
            }
            // Lock expired — reset in memory; persisted with the next save below
            voter.setFailedLoginAttempts(0);
            voter.setAccountLockedUntil(null);
        }

        if (!passwordEncoder.matches(request.getPassword(), voter.getPasswordHash())) {
            int attempts = voter.getFailedLoginAttempts() + 1;
            voter.setFailedLoginAttempts(attempts);

            if (attempts >= maxFailedAttempts) {
                voter.setAccountLockedUntil(
                        LocalDateTime.now().plusMinutes(lockDurationMinutes));
                voterRepository.save(voter);
                auditLogRepository.save(AuditLog.builder()
                        .actorType("VOTER")
                        .actorId(voter.getVoterId())
                        .action("ACCOUNT_LOCKED")
                        .ipAddress(ipAddress)
                        .build());
                throw new AccountLockedException(
                        "Account locked after too many failed attempts");
            }

            voterRepository.save(voter);
            auditLogRepository.save(AuditLog.builder()
                    .actorType("VOTER")
                    .actorId(voter.getVoterId())
                    .action("LOGIN_FAILED")
                    .ipAddress(ipAddress)
                    .build());
            throw new InvalidCredentialsException("Invalid credentials");
        }

        voter.setFailedLoginAttempts(0);
        voter.setAccountLockedUntil(null);
        voterRepository.save(voter);

        String token = jwtTokenProvider.generateToken(voter.getVoterId(), "ROLE_VOTER");

        auditLogRepository.save(AuditLog.builder()
                .actorType("VOTER")
                .actorId(voter.getVoterId())
                .action("LOGIN_SUCCESS")
                .ipAddress(ipAddress)
                .build());

        return LoginResponse.builder()
                .token(token)
                .role("ROLE_VOTER")
                .expiresIn(1800)
                .build();
    }

    private LoginResponse loginAdmin(LoginRequest request, String ipAddress) {
        Admin admin = adminRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new InvalidCredentialsException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), admin.getPasswordHash())) {
            auditLogRepository.save(AuditLog.builder()
                    .actorType("ADMIN")
                    .actorId(admin.getUsername())
                    .action("LOGIN_FAILED")
                    .ipAddress(ipAddress)
                    .build());
            throw new InvalidCredentialsException("Invalid credentials");
        }

        String token = jwtTokenProvider.generateToken(admin.getUsername(), "ROLE_ADMIN");

        auditLogRepository.save(AuditLog.builder()
                .actorType("ADMIN")
                .actorId(admin.getUsername())
                .action("LOGIN_SUCCESS")
                .ipAddress(ipAddress)
                .build());

        return LoginResponse.builder()
                .token(token)
                .role("ROLE_ADMIN")
                .expiresIn(1800)
                .build();
    }
}
