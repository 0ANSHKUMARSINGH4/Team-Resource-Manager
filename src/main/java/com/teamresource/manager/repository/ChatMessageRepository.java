package com.teamresource.manager.repository;

import com.teamresource.manager.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByGroupIdAndIdGreaterThanOrderByIdAsc(Long groupId, Long afterId);
    List<ChatMessage> findByGroupIdOrderByIdDesc(Long groupId, Pageable pageable);
    Optional<ChatMessage> findTopByGroupIdOrderByIdDesc(Long groupId);
}
