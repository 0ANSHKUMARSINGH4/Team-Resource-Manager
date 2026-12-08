package com.teamresource.manager.common.controller;

import org.springframework.context.annotation.Profile;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class HealthController {

    @GetMapping({"/api/v1/health", "/api/health", "/health", "/healthz", "/actuator/health"})
    public ResponseEntity<Map<String, String>> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "team-resource-manager"
        ));
    }

    @Profile("api-only")
    @RestController
    static class ApiOnlyRootController {
        @GetMapping("/")
        public ResponseEntity<Map<String, String>> root() {
            return ResponseEntity.ok(Map.of(
                    "status", "UP",
                    "service", "team-resource-manager-api",
                    "mode", "api-only"
            ));
        }
    }
}
