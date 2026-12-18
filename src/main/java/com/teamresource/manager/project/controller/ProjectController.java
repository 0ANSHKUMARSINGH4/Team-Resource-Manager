package com.teamresource.manager.project.controller;

import com.teamresource.manager.project.dto.ProjectRequest;
import com.teamresource.manager.project.dto.ProjectResponse;
import com.teamresource.manager.project.dto.ProjectStatusUpdateRequest;
import com.teamresource.manager.service.ProjectService;
import com.teamresource.manager.workspace.service.WorkspaceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping({"/api/v1/projects", "/api/projects"})
@RequiredArgsConstructor
public class ProjectController {

    private final ProjectService projectService;
    private final WorkspaceService workspaceService;

    @GetMapping
    public ResponseEntity<List<ProjectResponse>> getAllProjects(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId
    ) {
        return workspaceService.resolveOptionalAccess(authentication, workspaceId)
                .map(access -> ResponseEntity.ok(projectService.getAllProjects(access.workspaceId())))
                .orElseGet(() -> ResponseEntity.ok(List.of()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjectResponse> getProjectById(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAccess(authentication, workspaceId).workspaceId();
        return ResponseEntity.ok(projectService.getProjectById(resolvedWorkspaceId, id));
    }

    @PostMapping
    public ResponseEntity<ProjectResponse> createProject(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @Valid @RequestBody ProjectRequest request
    ) {
        WorkspaceService.WorkspaceAccess access = workspaceService.requireAdminAccess(authentication, workspaceId);
        ProjectResponse created = projectService.createProject(access.workspaceId(), request, access.user().getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProjectResponse> updateProject(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id,
            @Valid @RequestBody ProjectRequest request
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAdminAccess(authentication, workspaceId).workspaceId();
        return ResponseEntity.ok(projectService.updateProject(resolvedWorkspaceId, id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ProjectResponse> updateProjectStatus(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id,
            @Valid @RequestBody ProjectStatusUpdateRequest request
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAdminAccess(authentication, workspaceId).workspaceId();
        return ResponseEntity.ok(projectService.updateProjectStatus(resolvedWorkspaceId, id, request.getStatus()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProject(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAdminAccess(authentication, workspaceId).workspaceId();
        projectService.deleteProject(resolvedWorkspaceId, id);
        return ResponseEntity.noContent().build();
    }
}
