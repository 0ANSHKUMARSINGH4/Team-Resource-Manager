package com.teamresource.manager.service;

import com.teamresource.manager.entity.Transaction;
import com.teamresource.manager.finance.dto.FinanceSummaryResponse;
import com.teamresource.manager.finance.dto.TransactionRequest;
import com.teamresource.manager.finance.dto.TransactionResponse;
import com.teamresource.manager.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class FinanceService {

    private final TransactionRepository transactionRepository;

    // --- Vaadin Methods ---

    @Transactional(readOnly = true)
    public List<Transaction> findAll() {
        return transactionRepository.findAllByOrderByTransactionDateDesc();
    }

    @Transactional(readOnly = true)
    public List<Transaction> searchTransactions(String query, Pageable pageable) {
        return transactionRepository.findByDescriptionContainingIgnoreCaseOrderByTransactionDateDesc(query, pageable);
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalIncome() {
        return getTotals().income();
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalExpenses() {
        return getTotals().expenses();
    }

    @Transactional(readOnly = true)
    public BigDecimal getNetIncome() {
        Totals totals = getTotals();
        return totals.income().subtract(totals.expenses());
    }

    @Transactional(readOnly = true)
    public double getProfitMargin() {
        Totals totals = getTotals();
        return computeProfitMargin(totals.income(), totals.income().subtract(totals.expenses()));
    }

    @Transactional
    public Transaction save(Transaction transaction) {
        return transactionRepository.save(transaction);
    }

    @Transactional
    public void delete(Transaction transaction) {
        transactionRepository.delete(transaction);
    }

    // --- REST API Methods ---

    @Transactional(readOnly = true)
    public List<TransactionResponse> getAllTransactions() {
        return transactionRepository.findAllByOrderByTransactionDateDesc().stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TransactionResponse> getAllTransactions(Long workspaceId) {
        return transactionRepository.findByWorkspaceIdOrderByTransactionDateDesc(workspaceId).stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Transactional
    public TransactionResponse createTransaction(TransactionRequest request, Long userId) {
        return createTransaction(null, request, userId);
    }

    @Transactional
    public TransactionResponse createTransaction(Long workspaceId, TransactionRequest request, Long userId) {
        String type = request.getType().toUpperCase();
        LocalDate date = request.getTransactionDate() != null ? request.getTransactionDate() : LocalDate.now();

        Transaction transaction = Transaction.builder()
                .description(request.getDescription())
                .amount(request.getAmount())
                .type(type)
                .category(request.getCategory() != null ? request.getCategory().toUpperCase() : "GENERAL")
                .transactionDate(date)
                .recordedBy(userId)
                .workspaceId(workspaceId)
                .build();

        Transaction saved = transactionRepository.save(transaction);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public FinanceSummaryResponse getFinanceSummary() {
        return buildSummary(getTotals());
    }

    @Transactional(readOnly = true)
    public FinanceSummaryResponse getFinanceSummary(Long workspaceId) {
        if (workspaceId == null) {
            return emptySummary();
        }
        List<Transaction> txs = transactionRepository.findByWorkspaceIdOrderByTransactionDateDesc(workspaceId);
        if (txs.isEmpty()) {
            return emptySummary();
        }
        Totals totals = getTotals(workspaceId);
        BigDecimal income = totals.income();
        BigDecimal expenses = totals.expenses();
        BigDecimal netIncome = income.subtract(expenses);
        BigDecimal annualBudget = new BigDecimal("128000.00");
        double profitMargin = computeProfitMargin(income, netIncome);

        Map<YearMonth, BigDecimal[]> byMonth = new LinkedHashMap<>();
        txs.stream()
                .sorted(Comparator.comparing(t -> t.getTransactionDate() != null ? t.getTransactionDate() : LocalDate.now()))
                .forEach(t -> {
                    LocalDate d = t.getTransactionDate() != null ? t.getTransactionDate() : LocalDate.now();
                    YearMonth ym = YearMonth.from(d);
                    BigDecimal[] pair = byMonth.computeIfAbsent(ym, k -> new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
                    if ("INCOME".equalsIgnoreCase(t.getType())) {
                        pair[0] = pair[0].add(t.getAmount());
                    } else if ("EXPENSE".equalsIgnoreCase(t.getType())) {
                        pair[1] = pair[1].add(t.getAmount());
                    }
                });

        List<Map<String, Object>> cashFlow = new ArrayList<>();
        for (Map.Entry<YearMonth, BigDecimal[]> entry : byMonth.entrySet()) {
            BigDecimal mInc = entry.getValue()[0];
            BigDecimal mExp = entry.getValue()[1];
            Map<String, Object> point = new HashMap<>();
            point.put("month", entry.getKey().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH));
            point.put("income", mInc);
            point.put("expenses", mExp);
            point.put("net", mInc.subtract(mExp));
            cashFlow.add(point);
        }

        return FinanceSummaryResponse.builder()
                .totalBudget(annualBudget)
                .totalExpenses(expenses)
                .totalIncome(income)
                .netIncome(netIncome)
                .profitMargin(Math.round(profitMargin * 10.0) / 10.0)
                .monthlyCashFlow(cashFlow)
                .build();
    }

    public FinanceSummaryResponse emptySummary() {
        return FinanceSummaryResponse.builder()
                .totalBudget(BigDecimal.ZERO)
                .totalExpenses(BigDecimal.ZERO)
                .totalIncome(BigDecimal.ZERO)
                .netIncome(BigDecimal.ZERO)
                .profitMargin(0.0)
                .monthlyCashFlow(List.of())
                .build();
    }

    private FinanceSummaryResponse buildSummary(Totals totals) {
        BigDecimal income = totals.income();
        BigDecimal expenses = totals.expenses();
        BigDecimal netIncome = income.subtract(expenses);
        boolean hasActivity = income.compareTo(BigDecimal.ZERO) > 0 || expenses.compareTo(BigDecimal.ZERO) > 0;
        BigDecimal annualBudget = hasActivity ? new BigDecimal("128000.00") : BigDecimal.ZERO;

        double profitMargin = computeProfitMargin(income, netIncome);

        List<Map<String, Object>> cashFlow = new ArrayList<>();
        if (hasActivity) {
            String[] months = {"Jan", "Feb", "Mar", "Apr", "May", "Jun"};
            int[] incomeVals = {35000, 42000, 48000, 52000, 58000, 64000};
            int[] expenseVals = {18000, 22000, 20000, 24000, 21000, 25000};

            for (int i = 0; i < months.length; i++) {
                Map<String, Object> point = new HashMap<>();
                point.put("month", months[i]);
                point.put("income", incomeVals[i]);
                point.put("expenses", expenseVals[i]);
                point.put("net", incomeVals[i] - expenseVals[i]);
                cashFlow.add(point);
            }
        }

        return FinanceSummaryResponse.builder()
                .totalBudget(annualBudget)
                .totalExpenses(expenses)
                .totalIncome(income)
                .netIncome(netIncome)
                .profitMargin(Math.round(profitMargin * 10.0) / 10.0)
                .monthlyCashFlow(cashFlow)
                .build();
    }

    @Transactional
    public void deleteTransaction(Long id) {
        if (!transactionRepository.existsById(id)) {
            throw new IllegalArgumentException("Transaction not found with id: " + id);
        }
        transactionRepository.deleteById(id);
    }

    @Transactional
    public void deleteTransaction(Long workspaceId, Long id) {
        Transaction transaction = transactionRepository.findByIdAndWorkspaceId(id, workspaceId)
                .orElseThrow(() -> new IllegalArgumentException("Transaction not found with id: " + id));
        transactionRepository.delete(transaction);
    }

    private Totals getTotals() {
        return parseTotals(transactionRepository.sumAmountsByType());
    }

    private Totals getTotals(Long workspaceId) {
        return parseTotals(transactionRepository.sumAmountsByTypeAndWorkspaceId(workspaceId));
    }

    private Totals parseTotals(List<Object[]> rows) {
        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expenses = BigDecimal.ZERO;
        if (rows != null) {
            for (Object[] row : rows) {
                if (row == null || row.length < 2 || row[0] == null) {
                    continue;
                }
                String type = row[0].toString().toUpperCase();
                BigDecimal amount = toBigDecimal(row[1]);
                if ("INCOME".equals(type)) {
                    income = income.add(amount);
                } else if ("EXPENSE".equals(type)) {
                    expenses = expenses.add(amount);
                }
            }
        }
        return new Totals(income, expenses);
    }

    private BigDecimal toBigDecimal(Object value) {
        if (value == null) {
            return BigDecimal.ZERO;
        }
        if (value instanceof BigDecimal bd) {
            return bd;
        }
        return new BigDecimal(value.toString());
    }

    private double computeProfitMargin(BigDecimal income, BigDecimal netIncome) {
        if (income.compareTo(BigDecimal.ZERO) <= 0) {
            return 0.0;
        }
        return netIncome
                .divide(income, 4, RoundingMode.HALF_UP)
                .multiply(new BigDecimal("100"))
                .doubleValue();
    }

    private record Totals(BigDecimal income, BigDecimal expenses) {
    }

    private TransactionResponse mapToResponse(Transaction t) {
        return TransactionResponse.builder()
                .id(t.getId())
                .description(t.getDescription())
                .amount(t.getAmount())
                .type(t.getType())
                .category(t.getCategory())
                .transactionDate(t.getTransactionDate())
                .recordedBy(t.getRecordedBy())
                .createdAt(t.getCreatedAt())
                .build();
    }
}
