package com.teamresource.manager.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.net.URI;
import java.net.URISyntaxException;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

@Configuration
public class DatabaseConfig {

    private static final Logger log = LoggerFactory.getLogger(DatabaseConfig.class);

    private static final int DEFAULT_MAX_POOL_SIZE = 6;
    private static final int DEFAULT_MIN_IDLE = 1;
    private static final long DEFAULT_IDLE_TIMEOUT_MS = 300_000L;
    private static final long DEFAULT_MAX_LIFETIME_MS = 1_800_000L;
    private static final long DEFAULT_CONNECTION_TIMEOUT_MS = 20_000L;

    @Value("${DATABASE_URL:}")
    private String databaseUrl;

    @Value("${spring.datasource.url:}")
    private String springDatasourceUrl;

    @Value("${spring.datasource.username:sa}")
    private String defaultUsername;

    @Value("${spring.datasource.password:}")
    private String defaultPassword;

    @Value("${spring.datasource.driver-class-name:}")
    private String driverClassName;

    @Value("${spring.datasource.hikari.maximum-pool-size:6}")
    private int hikariMaxPoolSize = DEFAULT_MAX_POOL_SIZE;

    @Value("${spring.datasource.hikari.minimum-idle:1}")
    private int hikariMinIdle = DEFAULT_MIN_IDLE;

    @Value("${spring.datasource.hikari.idle-timeout:300000}")
    private long hikariIdleTimeout = DEFAULT_IDLE_TIMEOUT_MS;

    @Value("${spring.datasource.hikari.max-lifetime:1800000}")
    private long hikariMaxLifetime = DEFAULT_MAX_LIFETIME_MS;

    @Value("${spring.datasource.hikari.connection-timeout:20000}")
    private long hikariConnectionTimeout = DEFAULT_CONNECTION_TIMEOUT_MS;

    @Bean
    @Primary
    public DataSource dataSource() {
        String rawUrl = (databaseUrl != null && !databaseUrl.trim().isEmpty())
                ? databaseUrl.trim()
                : (springDatasourceUrl != null ? springDatasourceUrl.trim() : "");

        log.info("Configuring DataSource with URL source: {}", rawUrl.contains("@") ? "Render/Remote URI format" : rawUrl);

        HikariConfig config;
        if (rawUrl.startsWith("postgres://") || rawUrl.startsWith("postgresql://")) {
            config = parsePostgresUrl(rawUrl, defaultUsername, defaultPassword);
        } else if (rawUrl.startsWith("jdbc:postgresql:")) {
            config = parseStandardPostgresUrl(rawUrl, defaultUsername, defaultPassword);
        } else {
            config = createDefaultOrH2Config(rawUrl, defaultUsername, defaultPassword, driverClassName);
        }

        applyPoolTuning(config);
        return new HikariDataSource(config);
    }

    private void applyPoolTuning(HikariConfig config) {
        config.setMaximumPoolSize(hikariMaxPoolSize);
        config.setMinimumIdle(hikariMinIdle);
        config.setIdleTimeout(hikariIdleTimeout);
        config.setMaxLifetime(hikariMaxLifetime);
        config.setConnectionTimeout(hikariConnectionTimeout);
    }

    public static HikariConfig parsePostgresUrl(String rawUrl, String defaultUser, String defaultPass) {
        try {
            log.info("Parsing Render PostgreSQL URI...");
            URI dbUri = new URI(rawUrl);

            String username = defaultUser;
            String password = defaultPass;
            String rawUserInfo = dbUri.getRawUserInfo();

            if (rawUserInfo != null && !rawUserInfo.isEmpty()) {
                String[] credentials = rawUserInfo.split(":", 2);
                username = decodeUriComponent(credentials[0]);
                if (credentials.length > 1) {
                    password = decodeUriComponent(credentials[1]);
                }
            }

            String host = dbUri.getHost();
            int port = dbUri.getPort() != -1 ? dbUri.getPort() : 5432;
            String path = dbUri.getPath();
            if (path != null && path.startsWith("/")) {
                path = path.substring(1);
            }

            StringBuilder jdbcUrlBuilder = new StringBuilder("jdbc:postgresql://")
                    .append(host)
                    .append(":")
                    .append(port)
                    .append("/")
                    .append(path);

            if (dbUri.getQuery() != null && !dbUri.getQuery().isBlank()) {
                jdbcUrlBuilder.append("?").append(dbUri.getQuery());
            }

            String jdbcUrl = jdbcUrlBuilder.toString();
            log.info("Constructed PostgreSQL JDBC URL: jdbc:postgresql://{}:{}/{}", host, port, path);

            HikariConfig config = new HikariConfig();
            config.setJdbcUrl(jdbcUrl);
            config.setUsername(username);
            config.setPassword(password);
            config.setDriverClassName("org.postgresql.Driver");
            applyDefaultPoolSettings(config);

            return config;
        } catch (URISyntaxException e) {
            String safeUrl = redactCredentials(rawUrl);
            log.error("Failed to parse PostgreSQL DATABASE_URL URI: {} (reason: {})", safeUrl, e.getReason());
            throw new IllegalArgumentException("Invalid DATABASE_URL URI: " + safeUrl + " (" + e.getReason() + ")");
        }
    }

    public static HikariConfig parseStandardPostgresUrl(String jdbcUrl, String defaultUser, String defaultPass) {
        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(jdbcUrl);
        if (defaultUser != null && !defaultUser.isBlank()) {
            config.setUsername(defaultUser);
        }
        if (defaultPass != null && !defaultPass.isBlank()) {
            config.setPassword(defaultPass);
        }
        config.setDriverClassName("org.postgresql.Driver");
        applyDefaultPoolSettings(config);
        return config;
    }

    public static HikariConfig createDefaultOrH2Config(String rawUrl, String defaultUser, String defaultPass, String driverClass) {
        String jdbcUrl = (rawUrl != null && !rawUrl.isBlank())
                ? rawUrl
                : "jdbc:h2:mem:trmdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE";

        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(jdbcUrl);
        config.setUsername(defaultUser != null && !defaultUser.isBlank() ? defaultUser : "sa");
        config.setPassword(defaultPass != null ? defaultPass : "");
        config.setDriverClassName((driverClass != null && !driverClass.isBlank()) ? driverClass : "org.h2.Driver");

        return config;
    }

    private static void applyDefaultPoolSettings(HikariConfig config) {
        config.setMaximumPoolSize(DEFAULT_MAX_POOL_SIZE);
        config.setMinimumIdle(DEFAULT_MIN_IDLE);
        config.setIdleTimeout(DEFAULT_IDLE_TIMEOUT_MS);
        config.setMaxLifetime(DEFAULT_MAX_LIFETIME_MS);
        config.setConnectionTimeout(DEFAULT_CONNECTION_TIMEOUT_MS);
    }

    private static String decodeUriComponent(String value) {
        return URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8);
    }

    static String redactCredentials(String rawUrl) {
        if (rawUrl == null) {
            return "";
        }
        return rawUrl.replaceAll("://[^/@]*@", "://***:***@");
    }
}
