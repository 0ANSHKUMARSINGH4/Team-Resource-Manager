package com.teamresource.manager.repository;

import com.teamresource.manager.entity.Project;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;

@Repository
public interface ProjectRepository extends JpaRepository<Project, Long> {
    List<Project> findByStatus(String status);
    long countByStatusIn(Collection<String> statuses);
    List<Project> findAllByOrderByCreatedAtDesc();
}
