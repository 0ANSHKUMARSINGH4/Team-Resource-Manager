package com.teamresource.manager.workspace.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatGroupResponse {
    private Long id;
    private Long workspaceId;
    private String name;
    private String description;
    @JsonProperty("isPrivate")
    private boolean isPrivate;
    private long memberCount;
    private String lastMessagePreview;
    private String lastMessageSender;
    private LocalDateTime lastMessageAt;
}
