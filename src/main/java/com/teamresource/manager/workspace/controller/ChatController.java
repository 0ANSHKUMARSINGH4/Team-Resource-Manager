package com.teamresource.manager.workspace.controller;

import com.teamresource.manager.workspace.dto.ChatDtos;
import com.teamresource.manager.workspace.dto.ChatGroupResponse;
import com.teamresource.manager.workspace.dto.CreateChatGroupRequest;
import com.teamresource.manager.workspace.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping({"/api/v1/workspaces/{workspaceId}/groups", "/api/workspaces/{workspaceId}/groups"})
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @GetMapping
    public ResponseEntity<List<ChatGroupResponse>> listGroups(
            Authentication authentication,
            @PathVariable Long workspaceId
    ) {
        return ResponseEntity.ok(chatService.listGroups(authentication, workspaceId));
    }

    @PostMapping
    public ResponseEntity<ChatGroupResponse> createGroup(
            Authentication authentication,
            @PathVariable Long workspaceId,
            @Valid @RequestBody CreateChatGroupRequest request
    ) {
        ChatGroupResponse created = chatService.createGroup(authentication, workspaceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/{groupId}/members")
    public ResponseEntity<Void> addGroupMembers(
            Authentication authentication,
            @PathVariable Long workspaceId,
            @PathVariable Long groupId,
            @RequestBody ChatDtos.AddGroupMembersRequest request
    ) {
        chatService.addGroupMembers(authentication, workspaceId, groupId, request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{groupId}/messages")
    public ResponseEntity<List<ChatDtos.MessageResponse>> listMessages(
            Authentication authentication,
            @PathVariable Long workspaceId,
            @PathVariable Long groupId,
            @RequestParam(required = false) Long afterId
    ) {
        return ResponseEntity.ok(chatService.listMessages(authentication, workspaceId, groupId, afterId));
    }

    @PostMapping("/{groupId}/messages")
    public ResponseEntity<ChatDtos.MessageResponse> sendMessage(
            Authentication authentication,
            @PathVariable Long workspaceId,
            @PathVariable Long groupId,
            @Valid @RequestBody ChatDtos.SendMessageRequest request
    ) {
        ChatDtos.MessageResponse sent = chatService.sendMessage(authentication, workspaceId, groupId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(sent);
    }
}
