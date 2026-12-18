package com.teamresource.manager.workspace.controller;

import com.teamresource.manager.workspace.dto.AddWorkspaceMemberRequest;
import com.teamresource.manager.workspace.dto.CreateWorkspaceRequest;
import com.teamresource.manager.workspace.dto.WorkspaceMembersResponse;
import com.teamresource.manager.workspace.dto.WorkspaceResponse;
import com.teamresource.manager.workspace.service.WorkspaceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping({"/api/v1/workspaces", "/api/workspaces"})
@RequiredArgsConstructor
public class WorkspaceController {

    private final WorkspaceService workspaceService;

    @GetMapping
    public ResponseEntity<List<WorkspaceResponse>> listWorkspaces(Authentication authentication) {
        return ResponseEntity.ok(workspaceService.listWorkspacesForUser(authentication));
    }

    @PostMapping
    public ResponseEntity<WorkspaceResponse> createWorkspace(
            Authentication authentication,
            @Valid @RequestBody CreateWorkspaceRequest request
    ) {
        WorkspaceResponse created = workspaceService.createWorkspace(authentication, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/{workspaceId}/members")
    public ResponseEntity<WorkspaceMembersResponse> getMembers(
            Authentication authentication,
            @PathVariable Long workspaceId
    ) {
        return ResponseEntity.ok(workspaceService.getWorkspaceMembers(authentication, workspaceId));
    }

    @PostMapping("/{workspaceId}/members")
    public ResponseEntity<WorkspaceMembersResponse> addMember(
            Authentication authentication,
            @PathVariable Long workspaceId,
            @Valid @RequestBody AddWorkspaceMemberRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(workspaceService.addMemberByEmail(authentication, workspaceId, request));
    }

    @DeleteMapping("/{workspaceId}/members/{userId}")
    public ResponseEntity<Void> removeMember(
            Authentication authentication,
            @PathVariable Long workspaceId,
            @PathVariable Long userId
    ) {
        workspaceService.removeMember(authentication, workspaceId, userId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{workspaceId}/invites/{inviteId}")
    public ResponseEntity<Void> cancelInvite(
            Authentication authentication,
            @PathVariable Long workspaceId,
            @PathVariable Long inviteId
    ) {
        workspaceService.cancelInvite(authentication, workspaceId, inviteId);
        return ResponseEntity.noContent().build();
    }
}
