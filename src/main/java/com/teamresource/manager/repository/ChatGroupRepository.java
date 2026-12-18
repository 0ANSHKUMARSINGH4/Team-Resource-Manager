package com.teamresource.manager.repository;

import com.teamresource.manager.entity.ChatGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatGroupRepository extends JpaRepository<ChatGroup, Long> {
    List<ChatGroup> findByWorkspaceIdOrderByCreatedAtAsc(Long workspaceId);
    Optional<ChatGroup> findByWorkspaceIdAndNameIgnoreCase(Long workspaceId, String name);
    boolean existsByWorkspaceIdAndNameIgnoreCase(Long workspaceId, String name);
}
