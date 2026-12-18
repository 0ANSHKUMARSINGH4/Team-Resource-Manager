package com.teamresource.manager.workspace.service;

import com.teamresource.manager.entity.ChatGroup;
import com.teamresource.manager.entity.User;
import com.teamresource.manager.entity.Workspace;
import com.teamresource.manager.entity.WorkspaceInvite;
import com.teamresource.manager.entity.WorkspaceMember;
import com.teamresource.manager.repository.ChatGroupMemberRepository;
import com.teamresource.manager.repository.ChatGroupRepository;
import com.teamresource.manager.repository.UserRepository;
import com.teamresource.manager.repository.WorkspaceInviteRepository;
import com.teamresource.manager.repository.WorkspaceMemberRepository;
import com.teamresource.manager.repository.WorkspaceRepository;
import com.teamresource.manager.workspace.dto.AddWorkspaceMemberRequest;
import com.teamresource.manager.workspace.dto.CreateWorkspaceRequest;
import com.teamresource.manager.workspace.dto.WorkspaceMembersResponse;
import com.teamresource.manager.workspace.dto.WorkspaceResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class WorkspaceService {

    public static final String ROLE_ADMIN = "ADMIN";
    public static final String ROLE_MEMBER = "MEMBER";
    private static final String DEFAULT_HQ_NAME = "TRM HQ";
    private static final String DEFAULT_CHANNEL = "general";

    public record WorkspaceAccess(Workspace workspace, WorkspaceMember membership, User user) {
        public Long workspaceId() {
            return workspace.getId();
        }

        public boolean isAdmin() {
            return ROLE_ADMIN.equalsIgnoreCase(membership.getRole());
        }
    }

    private final WorkspaceRepository workspaceRepository;
    private final WorkspaceMemberRepository workspaceMemberRepository;
    private final WorkspaceInviteRepository workspaceInviteRepository;
    private final ChatGroupRepository chatGroupRepository;
    private final ChatGroupMemberRepository chatGroupMemberRepository;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public static boolean isSystemAdmin(User user) {
        return user != null
                && (ROLE_ADMIN.equalsIgnoreCase(user.getRole())
                || "admin@trm.com".equalsIgnoreCase(user.getEmail()));
    }

    public User requireAuthenticatedUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new BadCredentialsException("Authentication required.");
        }
        String normalizedEmail = normalizeEmail(authentication.getName());
        return userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + normalizedEmail));
    }

    @Transactional
    public Optional<WorkspaceAccess> resolveOptionalAccess(Authentication authentication, Long requestedWorkspaceId) {
        User user = requireAuthenticatedUser(authentication);
        onUserAuthenticatedOrCreated(user);

        List<WorkspaceMember> memberships = workspaceMemberRepository.findByUserIdOrderByIdAsc(user.getId());
        if (memberships.isEmpty()) {
            if (requestedWorkspaceId != null) {
                throw new AccessDeniedException("You do not belong to this workspace.");
            }
            return Optional.empty();
        }

        WorkspaceMember targetMembership;
        if (requestedWorkspaceId != null) {
            targetMembership = workspaceMemberRepository
                    .findByWorkspaceIdAndUserId(requestedWorkspaceId, user.getId())
                    .orElseThrow(() -> new AccessDeniedException("You do not belong to this workspace."));
        } else {
            targetMembership = memberships.get(0);
        }

        Workspace workspace = workspaceRepository.findById(targetMembership.getWorkspaceId())
                .orElseThrow(() -> new IllegalArgumentException("Workspace not found."));
        return Optional.of(new WorkspaceAccess(workspace, targetMembership, user));
    }

    @Transactional
    public WorkspaceAccess requireAccess(Authentication authentication, Long requestedWorkspaceId) {
        return resolveOptionalAccess(authentication, requestedWorkspaceId)
                .orElseThrow(() -> new AccessDeniedException("You have not been added to any team workspace yet."));
    }

    @Transactional
    public WorkspaceAccess requireAdminAccess(Authentication authentication, Long requestedWorkspaceId) {
        WorkspaceAccess access = requireAccess(authentication, requestedWorkspaceId);
        if (!access.isAdmin()) {
            throw new AccessDeniedException("Only workspace admins can perform this action.");
        }
        return access;
    }

    @Transactional
    public void onUserAuthenticatedOrCreated(User user) {
        if (user == null || user.getId() == null) {
            return;
        }
        consumePendingInvites(user);
        if (isSystemAdmin(user) && workspaceMemberRepository.findByUserIdOrderByIdAsc(user.getId()).isEmpty()) {
            createWorkspaceInternal(DEFAULT_HQ_NAME, user.getId());
        }
    }

    @Transactional
    public void bootstrapExistingDataIfNeeded() {
        long userCount = userRepository.count();
        if (userCount == 0) {
            return;
        }

        boolean hasOrphanRecords = countOrphanRows("employees") > 0
                || countOrphanRows("projects") > 0
                || countOrphanRows("transactions") > 0;

        Optional<User> adminOpt = userRepository.findByEmailIgnoreCase("admin@trm.com");
        if (adminOpt.isPresent()) {
            User admin = adminOpt.get();
            if (!ROLE_ADMIN.equalsIgnoreCase(admin.getRole())) {
                admin.setRole(ROLE_ADMIN);
                admin = userRepository.save(admin);
            }
            Long adminId = admin.getId();
            List<WorkspaceMember> adminMemberships = workspaceMemberRepository.findByUserIdOrderByIdAsc(adminId);
            Workspace hqWorkspace;
            if (adminMemberships.isEmpty()) {
                hqWorkspace = createWorkspaceInternal(DEFAULT_HQ_NAME, adminId);
            } else {
                hqWorkspace = workspaceRepository.findById(adminMemberships.get(0).getWorkspaceId())
                        .orElseGet(() -> createWorkspaceInternal(DEFAULT_HQ_NAME, adminId));
            }
            if (hasOrphanRecords) {
                assignOrphanRecordsToWorkspace(hqWorkspace.getId());
            }
        } else if (hasOrphanRecords) {
            List<User> allUsers = userRepository.findAll();
            if (!allUsers.isEmpty()) {
                User firstUser = allUsers.get(0);
                onUserAuthenticatedOrCreated(firstUser);
                List<WorkspaceMember> memberships = workspaceMemberRepository.findByUserIdOrderByIdAsc(firstUser.getId());
                if (!memberships.isEmpty()) {
                    assignOrphanRecordsToWorkspace(memberships.get(0).getWorkspaceId());
                }
            }
        }
    }

    @Transactional
    public List<WorkspaceResponse> listWorkspacesForUser(Authentication authentication) {
        User user = requireAuthenticatedUser(authentication);
        onUserAuthenticatedOrCreated(user);

        List<WorkspaceMember> memberships = workspaceMemberRepository.findByUserIdOrderByIdAsc(user.getId());
        List<Long> wsIds = memberships.stream().map(WorkspaceMember::getWorkspaceId).toList();
        Map<Long, Workspace> workspacesById = workspaceRepository.findAllById(wsIds).stream()
                .collect(Collectors.toMap(Workspace::getId, Function.identity()));

        List<WorkspaceResponse> responses = new ArrayList<>();
        for (WorkspaceMember membership : memberships) {
            Workspace ws = workspacesById.get(membership.getWorkspaceId());
            if (ws == null) {
                continue;
            }
            responses.add(toWorkspaceResponse(ws, membership, user.getId()));
        }
        return responses;
    }

    @Transactional
    public WorkspaceResponse createWorkspace(Authentication authentication, CreateWorkspaceRequest request) {
        User user = requireAuthenticatedUser(authentication);
        if (!isSystemAdmin(user)) {
            throw new AccessDeniedException("Only system administrators can create new team workspaces.");
        }
        String trimmedName = request.getName().trim();
        Workspace workspace = createWorkspaceInternal(trimmedName, user.getId());
        WorkspaceMember membership = workspaceMemberRepository
                .findByWorkspaceIdAndUserId(workspace.getId(), user.getId())
                .orElseThrow();
        return toWorkspaceResponse(workspace, membership, user.getId());
    }

    @Transactional(readOnly = true)
    public WorkspaceMembersResponse getWorkspaceMembers(Authentication authentication, Long workspaceId) {
        WorkspaceAccess access = requireAccess(authentication, workspaceId);

        List<WorkspaceMember> memberships = workspaceMemberRepository.findByWorkspaceIdOrderByIdAsc(access.workspaceId());
        List<Long> userIds = memberships.stream().map(WorkspaceMember::getUserId).toList();
        Map<Long, User> usersById = userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        List<WorkspaceMembersResponse.MemberItem> memberItems = new ArrayList<>();
        for (WorkspaceMember m : memberships) {
            User memberUser = usersById.get(m.getUserId());
            if (memberUser == null) {
                continue;
            }
            memberItems.add(WorkspaceMembersResponse.MemberItem.builder()
                    .userId(memberUser.getId())
                    .email(memberUser.getEmail())
                    .fullName(memberUser.getFullName())
                    .role(m.getRole())
                    .isOwner(memberUser.getId().equals(access.workspace().getOwnerId()))
                    .joinedAt(m.getJoinedAt())
                    .build());
        }

        List<WorkspaceMembersResponse.InviteItem> inviteItems = workspaceInviteRepository
                .findByWorkspaceIdOrderByCreatedAtDesc(access.workspaceId()).stream()
                .map(inv -> WorkspaceMembersResponse.InviteItem.builder()
                        .id(inv.getId())
                        .email(inv.getEmail())
                        .role(inv.getRole())
                        .createdAt(inv.getCreatedAt())
                        .build())
                .toList();

        return WorkspaceMembersResponse.builder()
                .myRole(access.membership().getRole())
                .members(memberItems)
                .invites(inviteItems)
                .build();
    }

    @Transactional
    public WorkspaceMembersResponse addMemberByEmail(
            Authentication authentication,
            Long workspaceId,
            AddWorkspaceMemberRequest request
    ) {
        WorkspaceAccess access = requireAccess(authentication, workspaceId);
        if (!access.isAdmin()) {
            throw new AccessDeniedException("Only workspace admins can add team members.");
        }

        String normalizedEmail = normalizeEmail(request.getEmail());
        String role = ROLE_ADMIN.equalsIgnoreCase(request.getRole()) ? ROLE_ADMIN : ROLE_MEMBER;

        Optional<User> targetUserOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (targetUserOpt.isPresent()) {
            User targetUser = targetUserOpt.get();
            if (workspaceMemberRepository.existsByWorkspaceIdAndUserId(access.workspaceId(), targetUser.getId())) {
                throw new IllegalArgumentException(normalizedEmail + " is already a member of this workspace.");
            }
            workspaceMemberRepository.save(WorkspaceMember.builder()
                    .workspaceId(access.workspaceId())
                    .userId(targetUser.getId())
                    .role(role)
                    .build());
            workspaceInviteRepository.findByWorkspaceIdAndEmailIgnoreCase(access.workspaceId(), normalizedEmail)
                    .ifPresent(workspaceInviteRepository::delete);
        } else {
            Optional<WorkspaceInvite> existingInvite = workspaceInviteRepository
                    .findByWorkspaceIdAndEmailIgnoreCase(access.workspaceId(), normalizedEmail);
            if (existingInvite.isPresent()) {
                WorkspaceInvite invite = existingInvite.get();
                invite.setRole(role);
                workspaceInviteRepository.save(invite);
            } else {
                workspaceInviteRepository.save(WorkspaceInvite.builder()
                        .workspaceId(access.workspaceId())
                        .email(normalizedEmail)
                        .role(role)
                        .invitedBy(access.user().getId())
                        .build());
            }
        }

        return getWorkspaceMembers(authentication, access.workspaceId());
    }

    @Transactional
    public void removeMember(Authentication authentication, Long workspaceId, Long targetUserId) {
        WorkspaceAccess access = requireAccess(authentication, workspaceId);
        if (!access.isAdmin()) {
            throw new AccessDeniedException("Only workspace admins can remove team members.");
        }
        if (targetUserId.equals(access.workspace().getOwnerId())) {
            throw new IllegalArgumentException("Cannot remove the workspace owner.");
        }

        WorkspaceMember membership = workspaceMemberRepository
                .findByWorkspaceIdAndUserId(access.workspaceId(), targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Member not found in this workspace."));
        List<Long> groupIds = chatGroupRepository.findByWorkspaceIdOrderByCreatedAtAsc(access.workspaceId()).stream()
                .map(ChatGroup::getId)
                .toList();
        if (!groupIds.isEmpty()) {
            chatGroupMemberRepository.deleteByGroupIdInAndUserId(groupIds, targetUserId);
        }
        workspaceMemberRepository.delete(membership);
    }

    @Transactional
    public void cancelInvite(Authentication authentication, Long workspaceId, Long inviteId) {
        WorkspaceAccess access = requireAccess(authentication, workspaceId);
        if (!access.isAdmin()) {
            throw new AccessDeniedException("Only workspace admins can cancel invites.");
        }
        WorkspaceInvite invite = workspaceInviteRepository.findById(inviteId)
                .orElseThrow(() -> new IllegalArgumentException("Invite not found."));
        if (!invite.getWorkspaceId().equals(access.workspaceId())) {
            throw new AccessDeniedException("Invite does not belong to this workspace.");
        }
        workspaceInviteRepository.delete(invite);
    }

    @Transactional
    public void handleUserAccountDeletion(Long userId, String email) {
        if (email != null && !email.isBlank()) {
            workspaceInviteRepository.deleteByEmailIgnoreCase(normalizeEmail(email));
        }
        List<Workspace> ownedWorkspaces = workspaceRepository.findByOwnerId(userId);
        for (Workspace ws : ownedWorkspaces) {
            List<WorkspaceMember> members = workspaceMemberRepository.findByWorkspaceIdOrderByIdAsc(ws.getId());
            Optional<WorkspaceMember> successor = members.stream()
                    .filter(m -> !m.getUserId().equals(userId))
                    .findFirst();
            if (successor.isPresent()) {
                WorkspaceMember nextOwner = successor.get();
                nextOwner.setRole(ROLE_ADMIN);
                workspaceMemberRepository.save(nextOwner);
                ws.setOwnerId(nextOwner.getUserId());
                workspaceRepository.save(ws);
            } else {
                deleteWorkspaceAndData(ws.getId());
            }
        }
    }

    private Workspace createWorkspaceInternal(String name, Long ownerId) {
        Workspace workspace = workspaceRepository.save(Workspace.builder()
                .name(name)
                .ownerId(ownerId)
                .build());

        workspaceMemberRepository.save(WorkspaceMember.builder()
                .workspaceId(workspace.getId())
                .userId(ownerId)
                .role(ROLE_ADMIN)
                .build());

        chatGroupRepository.save(ChatGroup.builder()
                .workspaceId(workspace.getId())
                .name(DEFAULT_CHANNEL)
                .description("Company-wide announcements and general team chat")
                .isPrivate(false)
                .createdBy(ownerId)
                .build());

        return workspace;
    }

    private void consumePendingInvites(User user) {
        List<WorkspaceInvite> invites = workspaceInviteRepository.findByEmailIgnoreCase(normalizeEmail(user.getEmail()));
        if (invites.isEmpty()) {
            return;
        }
        for (WorkspaceInvite invite : invites) {
            if (!workspaceMemberRepository.existsByWorkspaceIdAndUserId(invite.getWorkspaceId(), user.getId())
                    && workspaceRepository.existsById(invite.getWorkspaceId())) {
                workspaceMemberRepository.save(WorkspaceMember.builder()
                        .workspaceId(invite.getWorkspaceId())
                        .userId(user.getId())
                        .role(invite.getRole())
                        .build());
            }
            workspaceInviteRepository.delete(invite);
        }
    }

    private WorkspaceResponse toWorkspaceResponse(Workspace ws, WorkspaceMember membership, Long userId) {
        return WorkspaceResponse.builder()
                .id(ws.getId())
                .name(ws.getName())
                .ownerId(ws.getOwnerId())
                .myRole(membership.getRole())
                .memberCount(workspaceMemberRepository.countByWorkspaceId(ws.getId()))
                .isOwner(ws.getOwnerId().equals(userId))
                .createdAt(ws.getCreatedAt())
                .build();
    }

    private long countOrphanRows(String table) {
        Long count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM " + table + " WHERE workspace_id IS NULL", Long.class);
        return count != null ? count : 0L;
    }

    private void assignOrphanRecordsToWorkspace(Long workspaceId) {
        jdbcTemplate.update("UPDATE employees SET workspace_id = ? WHERE workspace_id IS NULL", workspaceId);
        jdbcTemplate.update("UPDATE projects SET workspace_id = ? WHERE workspace_id IS NULL", workspaceId);
        jdbcTemplate.update("UPDATE transactions SET workspace_id = ? WHERE workspace_id IS NULL", workspaceId);
        jdbcTemplate.update("UPDATE events SET workspace_id = ? WHERE workspace_id IS NULL", workspaceId);
        jdbcTemplate.update("UPDATE activity_log SET workspace_id = ? WHERE workspace_id IS NULL", workspaceId);
    }

    private void deleteWorkspaceAndData(Long workspaceId) {
        jdbcTemplate.update("DELETE FROM events WHERE workspace_id = ?", workspaceId);
        jdbcTemplate.update("DELETE FROM activity_log WHERE workspace_id = ?", workspaceId);
        jdbcTemplate.update("DELETE FROM transactions WHERE workspace_id = ?", workspaceId);
        jdbcTemplate.update("DELETE FROM projects WHERE workspace_id = ?", workspaceId);
        jdbcTemplate.update("DELETE FROM employees WHERE workspace_id = ?", workspaceId);
        workspaceRepository.deleteById(workspaceId);
    }

    private static String derivePersonalWorkspaceName(User user) {
        if ("admin@trm.com".equalsIgnoreCase(user.getEmail())) {
            return DEFAULT_HQ_NAME;
        }
        String fullName = user.getFullName() != null ? user.getFullName().trim() : "";
        if (!fullName.isEmpty()) {
            String first = fullName.split("\\s+")[0];
            return first + "'s Workspace";
        }
        return "Personal Workspace";
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
