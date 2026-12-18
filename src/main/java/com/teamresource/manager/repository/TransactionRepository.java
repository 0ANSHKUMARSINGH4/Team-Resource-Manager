package com.teamresource.manager.repository;

import com.teamresource.manager.entity.Transaction;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findAllByOrderByTransactionDateDesc();

    List<Transaction> findByWorkspaceIdOrderByTransactionDateDesc(Long workspaceId);

    Optional<Transaction> findByIdAndWorkspaceId(Long id, Long workspaceId);

    List<Transaction> findByDescriptionContainingIgnoreCaseOrderByTransactionDateDesc(String description, Pageable pageable);

    @Query("SELECT UPPER(t.type), COALESCE(SUM(t.amount), 0) FROM Transaction t GROUP BY UPPER(t.type)")
    List<Object[]> sumAmountsByType();

    @Query("SELECT UPPER(t.type), COALESCE(SUM(t.amount), 0) FROM Transaction t WHERE t.workspaceId = :workspaceId GROUP BY UPPER(t.type)")
    List<Object[]> sumAmountsByTypeAndWorkspaceId(@Param("workspaceId") Long workspaceId);
}
