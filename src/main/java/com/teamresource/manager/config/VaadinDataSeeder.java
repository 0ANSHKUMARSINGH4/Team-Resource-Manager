package com.teamresource.manager.config;

import com.teamresource.manager.entity.ActivityLog;
import com.teamresource.manager.entity.Event;
import com.teamresource.manager.repository.ActivityLogRepository;
import com.teamresource.manager.repository.EventRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Seeds Vaadin-only sample data (calendar events and audit activity logs).
 * Excluded in {@code api-only} builds and profiles.
 */
@Component
@Profile("!api-only")
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
public class VaadinDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(VaadinDataSeeder.class);

    private final EventRepository eventRepository;
    private final ActivityLogRepository activityLogRepository;

    @Override
    @Transactional
    public void run(String... args) {
        seedEvents();
        seedActivityLogs();
    }

    private void seedEvents() {
        if (eventRepository.count() == 0) {
            List<Event> events = List.of(
                    Event.builder()
                            .title("Sprint Review & Product Demo")
                            .description("Showcase pure Java Vaadin CRM release to stakeholders")
                            .startTime(LocalDateTime.now().plusDays(2).withHour(10).withMinute(0))
                            .endTime(LocalDateTime.now().plusDays(2).withHour(11).withMinute(30))
                            .type("MEETING")
                            .build(),
                    Event.builder()
                            .title("Q1 Budget & Financial Planning")
                            .description("Executive quarterly financial allocation and burn audit")
                            .startTime(LocalDateTime.now().plusDays(5).withHour(14).withMinute(0))
                            .endTime(LocalDateTime.now().plusDays(5).withHour(15).withMinute(30))
                            .type("FINANCE")
                            .build(),
                    Event.builder()
                            .title("Engineering Architecture Sync")
                            .description("PostgreSQL schema indexing and query optimization review")
                            .startTime(LocalDateTime.now().plusDays(7).withHour(16).withMinute(0))
                            .endTime(LocalDateTime.now().plusDays(7).withHour(17).withMinute(0))
                            .type("TECHNICAL")
                            .build()
            );
            eventRepository.saveAll(events);
            log.info("Seeded sample calendar events");
        }
    }

    private void seedActivityLogs() {
        if (activityLogRepository.count() == 0) {
            List<ActivityLog> logs = List.of(
                    ActivityLog.builder()
                            .action("CREATED")
                            .entityType("PROJECT")
                            .entityId(1L)
                            .performedAt(LocalDateTime.now().minusHours(2))
                            .build(),
                    ActivityLog.builder()
                            .action("UPDATED")
                            .entityType("EMPLOYEE")
                            .entityId(1L)
                            .performedAt(LocalDateTime.now().minusHours(5))
                            .build(),
                    ActivityLog.builder()
                            .action("RECORDED")
                            .entityType("TRANSACTION")
                            .entityId(1L)
                            .performedAt(LocalDateTime.now().minusHours(8))
                            .build()
            );
            activityLogRepository.saveAll(logs);
            log.info("Seeded sample activity logs");
        }
    }
}
