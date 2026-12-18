package com.teamresource.manager.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class GoogleTokenVerifierTest {

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Instant now = Instant.ofEpochSecond(1_800_000_000L);

    @Test
    void verifyRejectsWhenClientIdUnconfigured() {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier(objectMapper, "");
        assertEquals(false, verifier.isConfigured());
        assertEquals("", verifier.getPrimaryClientId());
        assertThrows(IllegalArgumentException.class, () -> verifier.verify("some-token"));
    }

    @Test
    void preservesPrimaryClientIdFromCommaSeparatedList() {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier(
                objectMapper,
                " first-client.apps.googleusercontent.com , second-client.apps.googleusercontent.com "
        );
        assertEquals(true, verifier.isConfigured());
        assertEquals("first-client.apps.googleusercontent.com", verifier.getPrimaryClientId());
    }

    @Test
    void validateClaimsAcceptsValidGoogleToken() throws Exception {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier(objectMapper, "client-123.apps.googleusercontent.com");
        JsonNode payload = objectMapper.readTree("""
                {
                  "aud": "client-123.apps.googleusercontent.com",
                  "iss": "https://accounts.google.com",
                  "email": "User.Example@GMAIL.com",
                  "email_verified": "true",
                  "name": "Example User",
                  "exp": "1800003600"
                }
                """);

        GoogleTokenVerifier.GoogleUserInfo info = verifier.validateClaims(payload, now);

        assertEquals("user.example@gmail.com", info.email());
        assertEquals("Example User", info.fullName());
    }

    @Test
    void validateClaimsRejectsWrongAudienceIssuerUnverifiedOrExpired() throws Exception {
        GoogleTokenVerifier verifier = new GoogleTokenVerifier(objectMapper, "expected-client.apps.googleusercontent.com");

        JsonNode wrongAud = objectMapper.readTree("""
                {"aud":"other-client","iss":"https://accounts.google.com","email":"a@b.com","email_verified":"true","exp":1800003600}
                """);
        assertThrows(BadCredentialsException.class, () -> verifier.validateClaims(wrongAud, now));

        JsonNode wrongIss = objectMapper.readTree("""
                {"aud":"expected-client.apps.googleusercontent.com","iss":"https://evil.example","email":"a@b.com","email_verified":"true","exp":1800003600}
                """);
        assertThrows(BadCredentialsException.class, () -> verifier.validateClaims(wrongIss, now));

        JsonNode unverified = objectMapper.readTree("""
                {"aud":"expected-client.apps.googleusercontent.com","iss":"accounts.google.com","email":"a@b.com","email_verified":"false","exp":1800003600}
                """);
        assertThrows(BadCredentialsException.class, () -> verifier.validateClaims(unverified, now));

        JsonNode expired = objectMapper.readTree("""
                {"aud":"expected-client.apps.googleusercontent.com","iss":"accounts.google.com","email":"a@b.com","email_verified":true,"exp":1799999999}
                """);
        assertThrows(BadCredentialsException.class, () -> verifier.validateClaims(expired, now));
    }
}
