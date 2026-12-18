package com.teamresource.manager.auth.service;

import com.teamresource.manager.auth.dto.AuthResponse;
import com.teamresource.manager.auth.dto.GoogleAuthRequest;
import com.teamresource.manager.auth.dto.LoginRequest;
import com.teamresource.manager.auth.dto.RegisterRequest;
import com.teamresource.manager.entity.User;
import com.teamresource.manager.repository.UserRepository;
import com.teamresource.manager.workspace.service.WorkspaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final List<String> USER_REFERENCE_CLEANUP_QUERIES = List.of(
            "UPDATE employees SET manager_id = NULL WHERE manager_id = ?",
            "UPDATE projects SET created_by = NULL WHERE created_by = ?",
            "UPDATE transactions SET recorded_by = NULL WHERE recorded_by = ?",
            "UPDATE events SET created_by = NULL WHERE created_by = ?",
            "UPDATE activity_log SET performed_by = NULL WHERE performed_by = ?"
    );

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final JdbcTemplate jdbcTemplate;
    private final WorkspaceService workspaceService;

    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DataIntegrityViolationException("Email already in use: " + normalizedEmail);
        }

        User user = User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName().trim())
                .role(WorkspaceService.ROLE_MEMBER)
                .build();

        userRepository.save(user);
        workspaceService.onUserAuthenticatedOrCreated(user);
        return buildAuthResponse(user);
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.getEmail());
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        normalizedEmail,
                        request.getPassword()
                )
        );

        Object principal = authentication.getPrincipal();
        User user = (principal instanceof User authenticatedUser)
                ? authenticatedUser
                : userRepository.findByEmailIgnoreCase(normalizedEmail)
                        .orElseThrow(() -> new UsernameNotFoundException("User not found: " + normalizedEmail));

        workspaceService.onUserAuthenticatedOrCreated(user);
        return buildAuthResponse(user);
    }

    public AuthResponse loginWithGoogle(GoogleAuthRequest request) {
        GoogleTokenVerifier.GoogleUserInfo googleUser = googleTokenVerifier.verify(request.getCredential());
        String normalizedEmail = normalizeEmail(googleUser.email());

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseGet(() -> createGoogleUser(normalizedEmail, googleUser.fullName()));

        workspaceService.onUserAuthenticatedOrCreated(user);
        return buildAuthResponse(user);
    }

    @Transactional
    public void deleteCurrentUserAccount(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new BadCredentialsException("Authentication required to delete account.");
        }

        String normalizedEmail = normalizeEmail(authentication.getName());
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + normalizedEmail));

        if (user.getId() != null) {
            for (String cleanupSql : USER_REFERENCE_CLEANUP_QUERIES) {
                jdbcTemplate.update(cleanupSql, user.getId());
            }
            workspaceService.handleUserAccountDeletion(user.getId(), user.getEmail());
        }
        userRepository.delete(user);
    }

    private User createGoogleUser(String normalizedEmail, String fullName) {
        User newUser = User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(generateRandomSecret()))
                .fullName(fullName)
                .role(WorkspaceService.ROLE_MEMBER)
                .build();
        return userRepository.save(newUser);
    }

    private AuthResponse buildAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        return AuthResponse.builder()
                .token(token)
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .build();
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String generateRandomSecret() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
