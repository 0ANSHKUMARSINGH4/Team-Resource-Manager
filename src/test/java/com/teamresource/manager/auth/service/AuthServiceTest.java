package com.teamresource.manager.auth.service;

import com.teamresource.manager.auth.dto.AuthResponse;
import com.teamresource.manager.auth.dto.GoogleAuthRequest;
import com.teamresource.manager.auth.dto.LoginRequest;
import com.teamresource.manager.auth.dto.RegisterRequest;
import com.teamresource.manager.entity.User;
import com.teamresource.manager.repository.UserRepository;
import com.teamresource.manager.workspace.service.WorkspaceService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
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
    @Mock
    private GoogleTokenVerifier googleTokenVerifier;
    @Mock
    private JdbcTemplate jdbcTemplate;
    @Mock
    private WorkspaceService workspaceService;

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
        verify(userRepository, never()).findByEmailIgnoreCase(any());
    }

    @Test
    void registerNormalizesEmailToLowercaseAndRejectsDuplicateCaseInsensitively() {
        RegisterRequest request = RegisterRequest.builder()
                .email("  Alex.Gmail@GMAIL.com ")
                .password("secret123")
                .fullName("  Alex Singh  ")
                .build();

        when(userRepository.existsByEmailIgnoreCase("alex.gmail@gmail.com")).thenReturn(false);
        when(passwordEncoder.encode("secret123")).thenReturn("hashed-pw");
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-reg");

        AuthResponse response = authService.register(request);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertEquals("alex.gmail@gmail.com", captor.getValue().getEmail());
        assertEquals("Alex Singh", captor.getValue().getFullName());
        assertEquals("MANAGER", captor.getValue().getRole());
        assertEquals("jwt-reg", response.getToken());

        when(userRepository.existsByEmailIgnoreCase("alex.gmail@gmail.com")).thenReturn(true);
        assertThrows(DataIntegrityViolationException.class, () -> authService.register(request));
    }

    @Test
    void loginWithGoogleCreatesManagerAccountWhenNewUser() {
        when(googleTokenVerifier.verify("google-id-token"))
                .thenReturn(new GoogleTokenVerifier.GoogleUserInfo("person@gmail.com", "Personal User"));
        when(userRepository.findByEmailIgnoreCase("person@gmail.com")).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenReturn("encoded-random");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(jwtService.generateToken(any(User.class))).thenReturn("jwt-google");

        AuthResponse response = authService.loginWithGoogle(new GoogleAuthRequest("google-id-token"));

        ArgumentCaptor<User> savedUser = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(savedUser.capture());
        assertEquals("person@gmail.com", savedUser.getValue().getEmail());
        assertEquals("Personal User", savedUser.getValue().getFullName());
        assertEquals("MANAGER", savedUser.getValue().getRole());
        assertEquals("encoded-random", savedUser.getValue().getPasswordHash());
        assertEquals("jwt-google", response.getToken());
    }

    @Test
    void loginWithGoogleReusesExistingUserCaseInsensitively() {
        User existing = User.builder()
                .email("person@gmail.com")
                .passwordHash("original-hash")
                .fullName("Existing Person")
                .role("MANAGER")
                .build();

        when(googleTokenVerifier.verify("google-id-token"))
                .thenReturn(new GoogleTokenVerifier.GoogleUserInfo("Person@Gmail.com", "Google Name"));
        when(userRepository.findByEmailIgnoreCase("person@gmail.com")).thenReturn(Optional.of(existing));
        when(jwtService.generateToken(existing)).thenReturn("jwt-existing");

        AuthResponse response = authService.loginWithGoogle(new GoogleAuthRequest("google-id-token"));

        verify(userRepository, never()).save(any());
        assertEquals("original-hash", existing.getPasswordHash());
        assertEquals("jwt-existing", response.getToken());
        assertNotEquals("", response.getEmail());
    }

    @Test
    void loginWithGooglePropagatesInvalidTokenError() {
        when(googleTokenVerifier.verify("bad-token"))
                .thenThrow(new BadCredentialsException("Invalid Google token"));

        assertThrows(BadCredentialsException.class,
                () -> authService.loginWithGoogle(new GoogleAuthRequest("bad-token")));
    }

    @Test
    void deleteCurrentUserAccountNullifiesReferencesAndDeletesUser() {
        User user = User.builder()
                .email("user@gmail.com")
                .passwordHash("encoded")
                .fullName("Test User")
                .role("MANAGER")
                .build();
        user.setId(42L);
        Authentication auth = new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities());

        when(userRepository.findByEmailIgnoreCase("user@gmail.com")).thenReturn(Optional.of(user));

        authService.deleteCurrentUserAccount(auth);

        verify(jdbcTemplate, times(5)).update(anyString(), eq(42L));
        verify(workspaceService).handleUserAccountDeletion(42L, "user@gmail.com");
        verify(userRepository).delete(user);
    }

    @Test
    void deleteCurrentUserAccountRejectsUnauthenticatedAndMissingUser() {
        assertThrows(BadCredentialsException.class, () -> authService.deleteCurrentUserAccount(null));

        User missing = User.builder()
                .email("gone@gmail.com")
                .passwordHash("encoded")
                .fullName("Gone User")
                .role("MANAGER")
                .build();
        Authentication auth = new UsernamePasswordAuthenticationToken(missing, null, missing.getAuthorities());
        when(userRepository.findByEmailIgnoreCase("gone@gmail.com")).thenReturn(Optional.empty());

        assertThrows(UsernameNotFoundException.class, () -> authService.deleteCurrentUserAccount(auth));
        verify(userRepository, never()).delete(any());
    }
}
