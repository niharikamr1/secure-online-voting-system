package com.voting.security;

import com.voting.entity.Admin;
import com.voting.entity.Voter;
import com.voting.repository.AdminRepository;
import com.voting.repository.VoterRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final VoterRepository voterRepository;
    private final AdminRepository adminRepository;

    public CustomUserDetailsService(VoterRepository voterRepository,
                                    AdminRepository adminRepository) {
        this.voterRepository = voterRepository;
        this.adminRepository = adminRepository;
    }

    // Called by JwtAuthenticationFilter — uses role claim to route to the correct table.
    public UserDetails loadUserBySubjectAndRole(String subject, String role) {
        if ("ROLE_ADMIN".equals(role)) {
            Admin admin = adminRepository.findByUsername(subject)
                    .orElseThrow(() -> new UsernameNotFoundException(
                            "Admin not found: " + subject));
            return User.withUsername(admin.getUsername())
                    .password(admin.getPasswordHash())
                    .authorities(List.of(new SimpleGrantedAuthority(role)))
                    .build();
        }
        Voter voter = voterRepository.findById(subject)
                .orElseThrow(() -> new UsernameNotFoundException(
                        "Voter not found: " + subject));
        return User.withUsername(voter.getVoterId())
                .password(voter.getPasswordHash() != null ? voter.getPasswordHash() : "")
                .authorities(List.of(new SimpleGrantedAuthority(role)))
                .build();
    }

    // Required by UserDetailsService — not called in the JWT filter path.
    // Tries admin by username first, then voter by voter_id.
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return adminRepository.findByUsername(username)
                .<UserDetails>map(admin -> User.withUsername(admin.getUsername())
                        .password(admin.getPasswordHash())
                        .authorities(List.of(new SimpleGrantedAuthority("ROLE_ADMIN")))
                        .build())
                .orElseGet(() -> voterRepository.findById(username)
                        .map(voter -> (UserDetails) User.withUsername(voter.getVoterId())
                                .password(voter.getPasswordHash() != null
                                        ? voter.getPasswordHash() : "")
                                .authorities(List.of(new SimpleGrantedAuthority("ROLE_VOTER")))
                                .build())
                        .orElseThrow(() -> new UsernameNotFoundException(
                                "User not found: " + username)));
    }
}
