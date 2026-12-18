package com.teamresource.manager.workspace.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceMembersResponse {
    private String myRole;
    private List<MemberItem> members;
    private List<InviteItem> invites;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MemberItem {
        private Long userId;
        private String email;
        private String fullName;
        private String role;
        private boolean isOwner;
        private LocalDateTime joinedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class InviteItem {
        private Long id;
        private String email;
        private String role;
        private LocalDateTime createdAt;
    }
}
