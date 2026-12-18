package com.teamresource.manager.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Verifies Google Identity Services ID tokens against Google's tokeninfo endpoint
 * using Java's built-in HttpClient so no extra OAuth SDK dependencies are required.
 */
@Service
public class GoogleTokenVerifier {

    private static final String TOKEN_INFO_ENDPOINT = "https://oauth2.googleapis.com/tokeninfo?id_token=";
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(10);
    private static final Set<String> VALID_ISSUERS = Set.of("accounts.google.com", "https://accounts.google.com");

    public record GoogleUserInfo(String email, String fullName) {}

    private final ObjectMapper objectMapper;
    private final String primaryClientId;
    private final Set<String> allowedClientIds;
    private volatile HttpClient httpClient;

    @Autowired
    public GoogleTokenVerifier(
            ObjectMapper objectMapper,
            @Value("${app.google.client-id:}") String configuredClientIds
    ) {
        this.objectMapper = objectMapper;
        this.allowedClientIds = parseAllowedClientIds(configuredClientIds);
        this.primaryClientId = this.allowedClientIds.stream().findFirst().orElse("");
    }

    public boolean isConfigured() {
        return !allowedClientIds.isEmpty();
    }

    public String getPrimaryClientId() {
        return primaryClientId;
    }

    public GoogleUserInfo verify(String idToken) {
        if (allowedClientIds.isEmpty()) {
            throw new IllegalArgumentException("Google Sign-In is not configured on the server.");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new BadCredentialsException("Google credential token is required.");
        }

        String encodedToken = URLEncoder.encode(idToken.trim(), StandardCharsets.UTF_8);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(TOKEN_INFO_ENDPOINT + encodedToken))
                .timeout(REQUEST_TIMEOUT)
                .GET()
                .build();

        try {
            HttpResponse<String> response = getHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                throw new BadCredentialsException("Invalid or expired Google credential.");
            }
            JsonNode payload = objectMapper.readTree(response.body());
            return validateClaims(payload, Instant.now());
        } catch (BadCredentialsException | IllegalArgumentException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while verifying Google sign-in token.", ex);
        } catch (IOException ex) {
            throw new IllegalStateException("Unable to reach Google authentication service.", ex);
        }
    }

    GoogleUserInfo validateClaims(JsonNode payload, Instant now) {
        if (payload == null || payload.isMissingNode()) {
            throw new BadCredentialsException("Empty Google token payload.");
        }

        String audience = textOrNull(payload, "aud");
        if (audience == null || !allowedClientIds.contains(audience)) {
            throw new BadCredentialsException("Google token audience does not match this application.");
        }

        String issuer = textOrNull(payload, "iss");
        if (issuer == null || !VALID_ISSUERS.contains(issuer)) {
            throw new BadCredentialsException("Invalid Google token issuer.");
        }

        JsonNode verifiedNode = payload.path("email_verified");
        boolean emailVerified = verifiedNode.asBoolean(false)
                || "true".equalsIgnoreCase(verifiedNode.asText(""));
        if (!emailVerified) {
            throw new BadCredentialsException("Google account email must be verified.");
        }

        long expEpochSeconds = payload.path("exp").asLong(0L);
        if (expEpochSeconds <= now.getEpochSecond()) {
            throw new BadCredentialsException("Google credential has expired.");
        }

        String rawEmail = textOrNull(payload, "email");
        if (rawEmail == null) {
            throw new BadCredentialsException("Google token did not include an email address.");
        }
        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);

        String fullName = textOrNull(payload, "name");
        if (fullName == null) {
            int atIdx = normalizedEmail.indexOf('@');
            fullName = atIdx > 0 ? normalizedEmail.substring(0, atIdx) : normalizedEmail;
        }

        return new GoogleUserInfo(normalizedEmail, fullName);
    }

    private HttpClient getHttpClient() {
        HttpClient client = httpClient;
        if (client == null) {
            synchronized (this) {
                client = httpClient;
                if (client == null) {
                    client = HttpClient.newBuilder()
                            .connectTimeout(REQUEST_TIMEOUT)
                            .build();
                    httpClient = client;
                }
            }
        }
        return client;
    }

    private static Set<String> parseAllowedClientIds(String configuredClientIds) {
        if (configuredClientIds == null || configuredClientIds.isBlank()) {
            return Set.of();
        }
        Set<String> ids = Arrays.stream(configuredClientIds.split(","))
                .map(String::trim)
                .filter(id -> !id.isEmpty())
                .collect(Collectors.toCollection(LinkedHashSet::new));
        return Collections.unmodifiableSet(ids);
    }

    private static String textOrNull(JsonNode node, String field) {
        String value = node.path(field).asText(null);
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
