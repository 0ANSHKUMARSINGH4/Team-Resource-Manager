package com.teamresource.manager.service;

import com.teamresource.manager.entity.ActivityLog;
import com.teamresource.manager.repository.ActivityLogRepository;
import com.teamresource.manager.repository.EmployeeRepository;
import com.teamresource.manager.repository.ProjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@Profile("!api-only")
@RequiredArgsConstructor
public class DashboardService {

    private final EmployeeRepository employeeRepository;
    private final ProjectRepository projectRepository;
    private final FinanceService financeService;
    private final ActivityLogRepository activityLogRepository;

    @Transactional(readOnly = true)
    public long getEmployeeCount() {
        return employeeRepository.count();
    }

    @Transactional(readOnly = true)
    public long getActiveProjectCount() {
        return projectRepository.countByStatusIn(List.of("IN_PROGRESS", "TODO"));
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalIncome() {
        return financeService.getTotalIncome();
    }

    @Transactional(readOnly = true)
    public BigDecimal getTotalExpenses() {
        return financeService.getTotalExpenses();
    }

    @Transactional(readOnly = true)
    public List<ActivityLog> getRecentActivities() {
        return activityLogRepository.findTop10ByOrderByPerformedAtDesc();
    }
}
