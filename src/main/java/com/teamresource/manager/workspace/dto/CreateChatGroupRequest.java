package com.teamresource.manager.workspace.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateChatGroupRequest {

    @NotBlank(message = "Group name is required")
    @Size(min = 2, max = 80, message = "Group name must be between 2 and 80 characters")
    private String name;

    @Size(max = 255, message = "Description must be 255 characters or fewer")
    private String description;

    @JsonProperty("isPrivate")
    private boolean isPrivate;

    private List<Long> memberUserIds;
}
