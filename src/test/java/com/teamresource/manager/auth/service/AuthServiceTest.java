package com.teamresource.manager.auth.service;

import com.teamresource.manager.auth.dto.AuthResponse;
import com.teamresource.manager.auth.dto.LoginRequest;
import com.teamresource.manager.entity.User;
import com.teamresource.manager.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private AuthenticationManager authenticationManager;

    @InjectMocks
    private AuthService authService;

    @Test
    void loginUsesAuthenticatedPrincipalWithoutExtraDbLookup() {
        User user = User.builder()
                .email("admin@trm.com")
                .passwordHash("encoded")
                .fullName("Admin Manager")
                .role("MANAGER")
                .build();
        Authentication auth = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());

        when(authenticationManager.authenticate(any())).thenReturn(auth);
        when(jwtService.generateToken(user)).thenReturn("jwt-token");

        LoginRequest request = new LoginRequest();
        request.setEmail("admin@trm.com");
        request.setPassword("admin123");

        AuthResponse response = authService.login(request);

        assertEquals("jwt-token", response.getToken());
        assertEquals("admin@trm.com", response.getEmail());
        assertEquals("Admin Manager", response.getFullName());
        verify(userRepository, never()).findByEmail(any());
    }
}
