package com.teamresource.manager.workspace.service;

import com.teamresource.manager.entity.ChatGroup;
import com.teamresource.manager.entity.ChatGroupMember;
import com.teamresource.manager.entity.ChatMessage;
import com.teamresource.manager.entity.User;
import com.teamresource.manager.repository.ChatGroupMemberRepository;
import com.teamresource.manager.repository.ChatGroupRepository;
import com.teamresource.manager.repository.ChatMessageRepository;
import com.teamresource.manager.repository.UserRepository;
import com.teamresource.manager.repository.WorkspaceMemberRepository;
import com.teamresource.manager.workspace.dto.ChatDtos;
import com.teamresource.manager.workspace.dto.ChatGroupResponse;
import com.teamresource.manager.workspace.dto.CreateChatGroupRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ChatService {

    private static final int INITIAL_MESSAGE_LIMIT = 100;

    private final WorkspaceService workspaceService;
    private final ChatGroupRepository chatGroupRepository;
    private final ChatGroupMemberRepository chatGroupMemberRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<ChatGroupResponse> listGroups(Authentication authentication, Long workspaceId) {
        WorkspaceService.WorkspaceAccess access = workspaceService.requireAccess(authentication, workspaceId);
        Long userId = access.user().getId();

        List<ChatGroup> allGroups = chatGroupRepository.findByWorkspaceIdOrderByCreatedAtAsc(access.workspaceId());
        long workspaceMemberCount = workspaceMemberRepository.countByWorkspaceId(access.workspaceId());

        List<ChatGroupResponse> visibleGroups = new ArrayList<>();
        for (ChatGroup group : allGroups) {
            if (group.isPrivate()
                    && !chatGroupMemberRepository.existsByGroupIdAndUserId(group.getId(), userId)) {
                continue;
            }
            long memberCount = group.isPrivate()
                    ? chatGroupMemberRepository.countByGroupId(group.getId())
                    : workspaceMemberCount;

            Optional<ChatMessage> lastMsgOpt = chatMessageRepository.findTopByGroupIdOrderByIdDesc(group.getId());
            String preview = null;
            String senderName = null;
            if (lastMsgOpt.isPresent()) {
                ChatMessage lastMsg = lastMsgOpt.get();
                preview = lastMsg.getContent();
                senderName = userRepository.findById(lastMsg.getSenderId())
                        .map(User::getFullName)
                        .orElse("Team Member");
            }

            visibleGroups.add(ChatGroupResponse.builder()
                    .id(group.getId())
                    .workspaceId(group.getWorkspaceId())
                    .name(group.getName())
                    .description(group.getDescription())
                    .isPrivate(group.isPrivate())
                    .memberCount(memberCount)
                    .lastMessagePreview(preview)
                    .lastMessageSender(senderName)
                    .lastMessageAt(lastMsgOpt.map(ChatMessage::getCreatedAt).orElse(group.getCreatedAt()))
                    .build());
        }
        return visibleGroups;
    }

    @Transactional
    public ChatGroupResponse createGroup(
            Authentication authentication,
            Long workspaceId,
            CreateChatGroupRequest request
    ) {
        WorkspaceService.WorkspaceAccess access = workspaceService.requireAccess(authentication, workspaceId);

        String normalizedName = normalizeGroupName(request.getName());
        if (normalizedName.isBlank()) {
            throw new IllegalArgumentException("Group name must contain letters or numbers.");
        }
        if (chatGroupRepository.existsByWorkspaceIdAndNameIgnoreCase(access.workspaceId(), normalizedName)) {
            throw new IllegalArgumentException("A group named #" + normalizedName + " already exists.");
        }

        ChatGroup group = chatGroupRepository.save(ChatGroup.builder()
                .workspaceId(access.workspaceId())
                .name(normalizedName)
                .description(request.getDescription() != null ? request.getDescription().trim() : null)
                .isPrivate(request.isPrivate())
                .createdBy(access.user().getId())
                .build());

        long memberCount;
        if (group.isPrivate()) {
            Set<Long> memberIds = new LinkedHashSet<>();
            memberIds.add(access.user().getId());
            if (request.getMemberUserIds() != null) {
                for (Long candidateId : request.getMemberUserIds()) {
                    if (candidateId != null
                            && workspaceMemberRepository.existsByWorkspaceIdAndUserId(access.workspaceId(), candidateId)) {
                        memberIds.add(candidateId);
                    }
                }
            }
            for (Long memberId : memberIds) {
                chatGroupMemberRepository.save(ChatGroupMember.builder()
                        .groupId(group.getId())
                        .userId(memberId)
                        .build());
            }
            memberCount = memberIds.size();
        } else {
            memberCount = workspaceMemberRepository.countByWorkspaceId(access.workspaceId());
        }

        return ChatGroupResponse.builder()
                .id(group.getId())
                .workspaceId(group.getWorkspaceId())
                .name(group.getName())
                .description(group.getDescription())
                .isPrivate(group.isPrivate())
                .memberCount(memberCount)
                .lastMessageAt(group.getCreatedAt())
                .build();
    }

    @Transactional
    public void addGroupMembers(
            Authentication authentication,
            Long workspaceId,
            Long groupId,
            ChatDtos.AddGroupMembersRequest request
    ) {
        WorkspaceService.WorkspaceAccess access = workspaceService.requireAccess(authentication, workspaceId);
        ChatGroup group = requireGroupAccess(access, groupId);

        if (!group.isPrivate()) {
            return;
        }
        boolean isCreator = access.user().getId().equals(group.getCreatedBy());
        if (!access.isAdmin() && !isCreator) {
            throw new AccessDeniedException("Only the group creator or a workspace admin can add members.");
        }
        if (request.getUserIds() == null) {
            return;
        }
        for (Long userId : request.getUserIds()) {
            if (userId != null
                    && workspaceMemberRepository.existsByWorkspaceIdAndUserId(access.workspaceId(), userId)
                    && !chatGroupMemberRepository.existsByGroupIdAndUserId(group.getId(), userId)) {
                chatGroupMemberRepository.save(ChatGroupMember.builder()
                        .groupId(group.getId())
                        .userId(userId)
                        .build());
            }
        }
    }

    @Transactional(readOnly = true)
    public List<ChatDtos.MessageResponse> listMessages(
            Authentication authentication,
            Long workspaceId,
            Long groupId,
            Long afterId
    ) {
        WorkspaceService.WorkspaceAccess access = workspaceService.requireAccess(authentication, workspaceId);
        ChatGroup group = requireGroupAccess(access, groupId);

        List<ChatMessage> messages;
        if (afterId != null && afterId > 0) {
            messages = chatMessageRepository.findByGroupIdAndIdGreaterThanOrderByIdAsc(group.getId(), afterId);
        } else {
            List<ChatMessage> latestDesc = new ArrayList<>(
                    chatMessageRepository.findByGroupIdOrderByIdDesc(group.getId(), PageRequest.of(0, INITIAL_MESSAGE_LIMIT))
            );
            Collections.reverse(latestDesc);
            messages = latestDesc;
        }

        if (messages.isEmpty()) {
            return List.of();
        }

        Set<Long> senderIds = messages.stream().map(ChatMessage::getSenderId).collect(Collectors.toSet());
        Map<Long, User> sendersById = userRepository.findAllById(senderIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        return messages.stream()
                .map(msg -> toMessageResponse(msg, sendersById.get(msg.getSenderId())))
                .toList();
    }

    @Transactional
    public ChatDtos.MessageResponse sendMessage(
            Authentication authentication,
            Long workspaceId,
            Long groupId,
            ChatDtos.SendMessageRequest request
    ) {
        WorkspaceService.WorkspaceAccess access = workspaceService.requireAccess(authentication, workspaceId);
        ChatGroup group = requireGroupAccess(access, groupId);

        ChatMessage saved = chatMessageRepository.save(ChatMessage.builder()
                .groupId(group.getId())
                .senderId(access.user().getId())
                .content(request.getContent().trim())
                .build());

        return toMessageResponse(saved, access.user());
    }

    private ChatGroup requireGroupAccess(WorkspaceService.WorkspaceAccess access, Long groupId) {
        ChatGroup group = chatGroupRepository.findById(groupId)
                .orElseThrow(() -> new IllegalArgumentException("Chat group not found."));
        if (!group.getWorkspaceId().equals(access.workspaceId())) {
            throw new AccessDeniedException("Chat group does not belong to this workspace.");
        }
        if (group.isPrivate()
                && !chatGroupMemberRepository.existsByGroupIdAndUserId(group.getId(), access.user().getId())) {
            throw new AccessDeniedException("You do not have access to this private group.");
        }
        return group;
    }

    private static ChatDtos.MessageResponse toMessageResponse(ChatMessage msg, User sender) {
        return ChatDtos.MessageResponse.builder()
                .id(msg.getId())
                .groupId(msg.getGroupId())
                .senderId(msg.getSenderId())
                .senderName(sender != null ? sender.getFullName() : "Removed User")
                .senderEmail(sender != null ? sender.getEmail() : "")
                .content(msg.getContent())
                .createdAt(msg.getCreatedAt())
                .build();
    }

    static String normalizeGroupName(String rawName) {
        if (rawName == null) {
            return "";
        }
        String cleaned = rawName.trim().replaceFirst("^#+", "");
        return cleaned.toLowerCase(Locale.ROOT)
                .replaceAll("\\s+", "-")
                .replaceAll("[^a-z0-9_-]", "");
    }
}
