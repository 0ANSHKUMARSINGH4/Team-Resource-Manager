package com.teamresource.manager.repository;

import com.teamresource.manager.entity.Workspace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkspaceRepository extends JpaRepository<Workspace, Long> {
    List<Workspace> findByOwnerId(Long ownerId);
    OptionalWorkspaceName findByNameIgnoreCase(String name);

    interface OptionalWorkspaceName {
        Long getId();
        String getName();
    }
}
