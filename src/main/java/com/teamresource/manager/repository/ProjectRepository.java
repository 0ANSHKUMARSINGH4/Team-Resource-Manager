package com.teamresource.manager.repository;

import com.teamresource.manager.entity.Project;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {
    long countByStatusIn(Collection<String> statuses);
    List<Project> findAllByOrderByCreatedAtDesc();
    List<Project> findByWorkspaceIdOrderByCreatedAtDesc(Long workspaceId);
    Optional<Project> findByIdAndWorkspaceId(Long id, Long workspaceId);
    List<Project> findByTitleContainingIgnoreCaseOrderByCreatedAtDesc(String title, Pageable pageable);
}
