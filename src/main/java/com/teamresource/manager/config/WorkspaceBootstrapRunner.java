package com.teamresource.manager.config;

import com.teamresource.manager.workspace.service.WorkspaceService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

@Component
@Order(2)
@RequiredArgsConstructor
public class WorkspaceBootstrapRunner implements ApplicationRunner {

    private final WorkspaceService workspaceService;

    @Override
    public void run(ApplicationArguments args) {
        workspaceService.bootstrapExistingDataIfNeeded();
    }
}
