package com.teamresource.manager.service;

import com.teamresource.manager.finance.dto.FinanceSummaryResponse;
import com.teamresource.manager.repository.TransactionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FinanceServiceTest {

    @Mock
    private TransactionRepository transactionRepository;

    @InjectMocks
    private FinanceService financeService;

    @Test
    void testNetIncomeCalculationUsesSingleAggregateQuery() {
        when(transactionRepository.sumAmountsByType()).thenReturn(List.of(
                new Object[]{"INCOME", new BigDecimal("100000.00")},
                new Object[]{"EXPENSE", new BigDecimal("40000.00")}
        ));

        BigDecimal net = financeService.getNetIncome();
        assertNotNull(net);
        assertEquals(new BigDecimal("60000.00"), net);
        verify(transactionRepository, times(1)).sumAmountsByType();
    }

    @Test
    void testProfitMarginCalculationUsesSingleAggregateQuery() {
        when(transactionRepository.sumAmountsByType()).thenReturn(List.of(
                new Object[]{"INCOME", new BigDecimal("100000.00")},
                new Object[]{"EXPENSE", new BigDecimal("20000.00")}
        ));

        double margin = financeService.getProfitMargin();
        assertEquals(80.0, margin, 0.01);
        verify(transactionRepository, times(1)).sumAmountsByType();
    }

    @Test
    void testFinanceSummaryUsesSingleAggregateQueryAndHandlesEmptyRows() {
        when(transactionRepository.sumAmountsByType()).thenReturn(Collections.emptyList());

        FinanceSummaryResponse summary = financeService.getFinanceSummary();
        assertEquals(BigDecimal.ZERO, summary.getTotalIncome());
        assertEquals(BigDecimal.ZERO, summary.getTotalExpenses());
        assertEquals(BigDecimal.ZERO, summary.getNetIncome());
        assertEquals(0.0, summary.getProfitMargin(), 0.01);
        verify(transactionRepository, times(1)).sumAmountsByType();
    }
}
