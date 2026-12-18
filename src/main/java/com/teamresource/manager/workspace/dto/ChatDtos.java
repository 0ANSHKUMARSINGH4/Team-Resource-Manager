package com.teamresource.manager.workspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

public final class ChatDtos {

    private ChatDtos() {}

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MessageResponse {
        private Long id;
        private Long groupId;
        private Long senderId;
        private String senderName;
        private String senderEmail;
        private String content;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SendMessageRequest {
        @NotBlank(message = "Message content cannot be empty")
        @Size(max = 2000, message = "Message must be 2000 characters or fewer")
        private String content;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AddGroupMembersRequest {
        private List<Long> userIds;
    }
}
