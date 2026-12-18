package com.teamresource.manager.employee.controller;

import com.teamresource.manager.common.dto.PagedResponse;
import com.teamresource.manager.employee.dto.EmployeeRequest;
import com.teamresource.manager.employee.dto.EmployeeResponse;
import com.teamresource.manager.service.EmployeeService;
import com.teamresource.manager.workspace.service.WorkspaceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping({"/api/v1/employees", "/api/employees"})
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;
    private final WorkspaceService workspaceService;

    @GetMapping
    public ResponseEntity<PagedResponse<EmployeeResponse>> getEmployees(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String department,
            @RequestParam(required = false) String status,
            @PageableDefault(size = 10, sort = "id", direction = Sort.Direction.ASC) Pageable pageable
    ) {
        return workspaceService.resolveOptionalAccess(authentication, workspaceId)
                .map(access -> ResponseEntity.ok(employeeService.getEmployees(access.workspaceId(), search, department, status, pageable)))
                .orElseGet(() -> ResponseEntity.ok(PagedResponse.<EmployeeResponse>builder()
                        .content(java.util.List.of())
                        .page(pageable.getPageNumber())
                        .size(pageable.getPageSize())
                        .totalElements(0)
                        .totalPages(0)
                        .last(true)
                        .build()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<EmployeeResponse> getEmployeeById(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAccess(authentication, workspaceId).workspaceId();
        return ResponseEntity.ok(employeeService.getEmployeeById(resolvedWorkspaceId, id));
    }

    @PostMapping
    public ResponseEntity<EmployeeResponse> createEmployee(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @Valid @RequestBody EmployeeRequest request
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAdminAccess(authentication, workspaceId).workspaceId();
        EmployeeResponse created = employeeService.createEmployee(resolvedWorkspaceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<EmployeeResponse> updateEmployee(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id,
            @Valid @RequestBody EmployeeRequest request
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAdminAccess(authentication, workspaceId).workspaceId();
        EmployeeResponse updated = employeeService.updateEmployee(resolvedWorkspaceId, id, request);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEmployee(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAdminAccess(authentication, workspaceId).workspaceId();
        employeeService.deleteEmployee(resolvedWorkspaceId, id);
        return ResponseEntity.noContent().build();
    }
}
