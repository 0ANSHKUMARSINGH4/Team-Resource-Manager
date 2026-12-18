package com.teamresource.manager.finance.controller;

import com.teamresource.manager.finance.dto.FinanceSummaryResponse;
import com.teamresource.manager.finance.dto.TransactionRequest;
import com.teamresource.manager.finance.dto.TransactionResponse;
import com.teamresource.manager.service.FinanceService;
import com.teamresource.manager.workspace.service.WorkspaceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping({"/api/v1/finance", "/api/finance"})
@RequiredArgsConstructor
public class FinanceController {

    private final FinanceService financeService;
    private final WorkspaceService workspaceService;

    @GetMapping("/transactions")
    public ResponseEntity<List<TransactionResponse>> getAllTransactions(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId
    ) {
        return workspaceService.resolveOptionalAccess(authentication, workspaceId)
                .map(access -> ResponseEntity.ok(financeService.getAllTransactions(access.workspaceId())))
                .orElseGet(() -> ResponseEntity.ok(List.of()));
    }

    @PostMapping("/transactions")
    public ResponseEntity<TransactionResponse> createTransaction(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @Valid @RequestBody TransactionRequest request
    ) {
        WorkspaceService.WorkspaceAccess access = workspaceService.requireAdminAccess(authentication, workspaceId);
        TransactionResponse response = financeService.createTransaction(access.workspaceId(), request, access.user().getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/summary")
    public ResponseEntity<FinanceSummaryResponse> getFinanceSummary(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId
    ) {
        return workspaceService.resolveOptionalAccess(authentication, workspaceId)
                .map(access -> ResponseEntity.ok(financeService.getFinanceSummary(access.workspaceId())))
                .orElseGet(() -> ResponseEntity.ok(financeService.emptySummary()));
    }

    @DeleteMapping("/transactions/{id}")
    public ResponseEntity<Void> deleteTransaction(
            Authentication authentication,
            @RequestHeader(value = "X-Workspace-Id", required = false) Long workspaceId,
            @PathVariable Long id
    ) {
        Long resolvedWorkspaceId = workspaceService.requireAdminAccess(authentication, workspaceId).workspaceId();
        financeService.deleteTransaction(resolvedWorkspaceId, id);
        return ResponseEntity.noContent().build();
    }
}
