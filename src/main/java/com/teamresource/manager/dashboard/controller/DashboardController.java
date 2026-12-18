package com.teamresource.manager.dashboard.controller;

import com.teamresource.manager.dashboard.dto.DashboardStatsResponse;
import com.teamresource.manager.repository.EmployeeRepository;
import com.teamresource.manager.workspace.service.WorkspaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/v1/dashboard", "/api/dashboard"})
@RequiredArgsConstructor
public class DashboardController {

    private final EmployeeRepository employeeRepository;
    private final WorkspaceService workspaceService;

    @GetMapping("/overview")
    @Transactional
    public ResponseEntity<DashboardStatsResponse> getOverview(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId
    ) {
        var accessOpt = workspaceService.resolveOptionalAccess(authentication, workspaceId);
        if (accessOpt.isEmpty()) {
            return ResponseEntity.ok(DashboardStatsResponse.builder()
                    .totalEmployees(0L)
                    .byDepartment(Map.of())
                    .byStatus(Map.of())
                    .byWorkMode(Map.of())
                    .permanentRate(0.0)
                    .averageDisciplineScore(0.0)
                    .build());
        }
        Long resolvedWorkspaceId = accessOpt.get().workspaceId();
        Map<String, Long> byDepartment = toMap(employeeRepository.countEmployeesByDepartmentAndWorkspaceId(resolvedWorkspaceId));
        Map<String, Long> byStatus = toMap(employeeRepository.countEmployeesByStatusAndWorkspaceId(resolvedWorkspaceId));
        Map<String, Long> byWorkMode = toMap(employeeRepository.countEmployeesByWorkModeAndWorkspaceId(resolvedWorkspaceId));

        long totalEmployees = byStatus.values().stream().mapToLong(Long::longValue).sum();

        long permanentCount = byStatus.getOrDefault("PERMANENT", 0L);
        double permanentRate = totalEmployees > 0
                ? Math.round(((double) permanentCount * 100.0 / totalEmployees) * 10.0) / 10.0
                : 0.0;

        Double avgDiscipline = employeeRepository.getAverageDisciplineScoreByWorkspaceId(resolvedWorkspaceId);
        double averageDisciplineScore = avgDiscipline != null
                ? Math.round(avgDiscipline * 10.0) / 10.0
                : 0.0;

        DashboardStatsResponse response = DashboardStatsResponse.builder()
                .totalEmployees(totalEmployees)
                .byDepartment(byDepartment)
                .byStatus(byStatus)
                .byWorkMode(byWorkMode)
                .permanentRate(permanentRate)
                .averageDisciplineScore(averageDisciplineScore)
                .build();

        return ResponseEntity.ok(response);
    }

    private Map<String, Long> toMap(List<Object[]> rows) {
        Map<String, Long> map = new HashMap<>();
        if (rows != null) {
            for (Object[] row : rows) {
                if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                    map.put(row[0].toString(), ((Number) row[1]).longValue());
                }
            }
        }
        return map;
    }
}
