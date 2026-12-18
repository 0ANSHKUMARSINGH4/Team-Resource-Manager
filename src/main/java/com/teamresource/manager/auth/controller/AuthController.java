package com.teamresource.manager.auth.controller;

import com.teamresource.manager.auth.dto.AuthResponse;
import com.teamresource.manager.auth.dto.GoogleAuthRequest;
import com.teamresource.manager.auth.dto.LoginRequest;
import com.teamresource.manager.auth.dto.RegisterRequest;
import com.teamresource.manager.auth.service.AuthService;
import com.teamresource.manager.auth.service.GoogleTokenVerifier;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping({"/api/v1/auth", "/api/auth"})
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final GoogleTokenVerifier googleTokenVerifier;

    @GetMapping("/config")
    public ResponseEntity<Map<String, Object>> authConfig() {
        return ResponseEntity.ok(Map.of(
                "googleEnabled", googleTokenVerifier.isConfigured(),
                "googleClientId", googleTokenVerifier.getPrimaryClientId()
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/google")
    public ResponseEntity<AuthResponse> loginWithGoogle(@Valid @RequestBody GoogleAuthRequest request) {
        return ResponseEntity.ok(authService.loginWithGoogle(request));
    }

    @DeleteMapping("/account")
    public ResponseEntity<Void> deleteAccount(Authentication authentication) {
        authService.deleteCurrentUserAccount(authentication);
        return ResponseEntity.noContent().build();
    }
}
