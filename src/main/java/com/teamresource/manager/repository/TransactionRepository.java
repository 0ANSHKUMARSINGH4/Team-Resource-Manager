package com.teamresource.manager.repository;

import com.teamresource.manager.entity.Transaction;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    List<Transaction> findAllByOrderByTransactionDateDesc();

    List<Transaction> findByDescriptionContainingIgnoreCaseOrderByTransactionDateDesc(String description, Pageable pageable);

    @Query("SELECT UPPER(t.type), COALESCE(SUM(t.amount), 0) FROM Transaction t GROUP BY UPPER(t.type)")
    List<Object[]> sumAmountsByType();
}
