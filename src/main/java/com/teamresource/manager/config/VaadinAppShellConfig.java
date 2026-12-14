package com.teamresource.manager.config;

import com.vaadin.flow.component.page.AppShellConfigurator;
import com.vaadin.flow.theme.Theme;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("!api-only")
@Theme(value = "trm")
public class VaadinAppShellConfig implements AppShellConfigurator {
}
