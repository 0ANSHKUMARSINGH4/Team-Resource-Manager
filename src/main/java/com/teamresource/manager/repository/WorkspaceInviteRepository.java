package com.teamresource.manager.repository;

import com.teamresource.manager.entity.WorkspaceInvite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkspaceInviteRepository extends JpaRepository<WorkspaceInvite, Long> {
    List<WorkspaceInvite> findByEmailIgnoreCase(String email);
    List<WorkspaceInvite> findByWorkspaceIdOrderByCreatedAtDesc(Long workspaceId);
    Optional<WorkspaceInvite> findByWorkspaceIdAndEmailIgnoreCase(Long workspaceId, String email);
    void deleteByEmailIgnoreCase(String email);
}
