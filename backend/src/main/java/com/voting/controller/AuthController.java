package com.voting.controller;

import com.voting.dto.request.ActivateAccountRequest;
import com.voting.dto.request.LoginRequest;
import com.voting.dto.response.ApiResponse;
import com.voting.dto.response.LoginResponse;
import com.voting.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/activate-account")
    public ResponseEntity<ApiResponse<Void>> activateAccount(
            @Valid @RequestBody ActivateAccountRequest request,
            HttpServletRequest httpRequest) {
        authService.activateAccount(request, getClientIp(httpRequest));
        return ResponseEntity.ok(ApiResponse.success("Account activated successfully"));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest) {
        LoginResponse data = authService.login(request, getClientIp(httpRequest));
        return ResponseEntity.ok(ApiResponse.success("Login successful", data));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @AuthenticationPrincipal UserDetails userDetails,
            HttpServletRequest httpRequest) {
        String actorId = userDetails.getUsername();
        String actorType = userDetails.getAuthorities().iterator().next()
                .getAuthority().equals("ROLE_ADMIN") ? "ADMIN" : "VOTER";
        authService.logout(actorId, actorType, getClientIp(httpRequest));
        return ResponseEntity.ok(ApiResponse.success("Logged out successfully"));
    }

    private String getClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
