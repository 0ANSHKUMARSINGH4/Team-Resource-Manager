package com.teamresource.manager.auth.service;

import com.teamresource.manager.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Date;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    private JwtService createJwtService(String secret, long expirationMs) {
        JwtService service = new JwtService();
        ReflectionTestUtils.setField(service, "secretKey", secret);
        ReflectionTestUtils.setField(service, "jwtExpiration", expirationMs);
        service.init();
        return service;
    }

    @Test
    void initFailsFastWhenSecretTooShort() {
        JwtService service = new JwtService();
        ReflectionTestUtils.setField(service, "secretKey", "too-short");
        ReflectionTestUtils.setField(service, "jwtExpiration", 86400000L);

        assertThrows(IllegalStateException.class, service::init);
    }

    @Test
    void generateAndValidateTokenSingleParse() {
        JwtService service = createJwtService(
                "myDefaultDevSecretKeyThatIsAtLeast256BitsLongForHS256Algorithm",
                60_000L
        );
        User user = User.builder()
                .email("admin@trm.com")
                .passwordHash("hash")
                .fullName("Admin")
                .role("MANAGER")
                .build();

        String token = service.generateToken(user);
        Claims claims = service.extractAllClaims(token);

        assertEquals("admin@trm.com", claims.getSubject());
        assertTrue(service.isTokenValid(claims, user));

        User otherUser = User.builder()
                .email("other@trm.com")
                .passwordHash("hash")
                .fullName("Other")
                .role("MANAGER")
                .build();
        assertFalse(service.isTokenValid(claims, otherUser));
        assertFalse(service.isTokenValid(null, user));
        assertFalse(service.isTokenValid(claims, null));
    }

    @Test
    void expiredTokenThrowsExpiredJwtException() {
        JwtService service = createJwtService(
                "myDefaultDevSecretKeyThatIsAtLeast256BitsLongForHS256Algorithm",
                -1_000L
        );
        User user = User.builder()
                .email("admin@trm.com")
                .passwordHash("hash")
                .fullName("Admin")
                .role("MANAGER")
                .build();

        String token = service.generateToken(user);
        assertThrows(ExpiredJwtException.class, () -> service.extractAllClaims(token));

        Claims expiredClaims = Jwts.claims()
                .subject("admin@trm.com")
                .expiration(new Date(System.currentTimeMillis() - 1_000L))
                .build();
        assertFalse(service.isTokenValid(expiredClaims, user));
    }
}
