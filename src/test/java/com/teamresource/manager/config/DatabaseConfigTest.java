package com.teamresource.manager.config;

import com.zaxxer.hikari.HikariConfig;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class DatabaseConfigTest {

    @Test
    void testRenderPostgresUrlParsing() {
        String renderUrl = "postgres://myuser:mypassword@dpg-abc123xyz-a.oregon-postgres.render.com:5432/crm_db?sslmode=require";
        HikariConfig config = DatabaseConfig.parsePostgresUrl(renderUrl, "defaultUser", "defaultPass");

        assertNotNull(config);
        assertEquals("jdbc:postgresql://dpg-abc123xyz-a.oregon-postgres.render.com:5432/crm_db?sslmode=require", config.getJdbcUrl());
        assertEquals("myuser", config.getUsername());
        assertEquals("mypassword", config.getPassword());
        assertEquals("org.postgresql.Driver", config.getDriverClassName());

        new DatabaseConfig().applyPoolTuning(config);
        assertEquals(4, config.getMaximumPoolSize());
        assertEquals(0, config.getMinimumIdle());
        assertEquals(240000L, config.getMaxLifetime());
        assertEquals(30000L, config.getInitializationFailTimeout());
    }

    @Test
    void testNeonPostgresUrlStripsChannelBindingAndKeepsSslMode() {
        String neonUrl = "postgresql://neondb_owner:secretPass@ep-patient-haze.us-west-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";
        HikariConfig config = DatabaseConfig.parsePostgresUrl(neonUrl, "defaultUser", "defaultPass");

        assertNotNull(config);
        assertEquals(
                "jdbc:postgresql://ep-patient-haze.us-west-2.aws.neon.tech:5432/neondb?sslmode=require",
                config.getJdbcUrl()
        );
        assertEquals("neondb_owner", config.getUsername());
        assertEquals("secretPass", config.getPassword());
    }

    @Test
    void testRenderPostgresUrlDecodesEncodedCredentialsAndPreservesPlus() {
        String renderUrl = "postgresql://user%40org:p%40ss%3Aword+1@db.example.com:5432/crm_db";
        HikariConfig config = DatabaseConfig.parsePostgresUrl(renderUrl, "defaultUser", "defaultPass");

        assertEquals("user@org", config.getUsername());
        assertEquals("p@ss:word+1", config.getPassword());
    }

    @Test
    void testRenderPostgresUrlRedactsCredentialsOnError() {
        String badUrl = "postgres://myuser:superSecretPass@bad host:5432/crm_db";
        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> DatabaseConfig.parsePostgresUrl(badUrl, "defaultUser", "defaultPass")
        );
        assertFalse(ex.getMessage().contains("superSecretPass"));
        assertFalse(ex.getMessage().contains("myuser"));
    }

    @Test
    void testStandardPostgresUrl() {
        String standardUrl = "jdbc:postgresql://localhost:5432/crm_db";
        HikariConfig config = DatabaseConfig.parseStandardPostgresUrl(standardUrl, "trm", "secret");

        assertNotNull(config);
        assertEquals("jdbc:postgresql://localhost:5432/crm_db", config.getJdbcUrl());
        assertEquals("trm", config.getUsername());
        assertEquals("secret", config.getPassword());
        assertEquals("org.postgresql.Driver", config.getDriverClassName());
    }

    @Test
    void testH2FallbackWhenNoDatabaseUrl() {
        HikariConfig config = DatabaseConfig.createDefaultOrH2Config("", "sa", "", "org.h2.Driver");

        assertNotNull(config);
        assertEquals("jdbc:h2:mem:trmdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE", config.getJdbcUrl());
        assertEquals("sa", config.getUsername());
        assertEquals("org.h2.Driver", config.getDriverClassName());
    }

    @Test
    void testH2UrlOverridesMismatchedPostgresDriver() {
        HikariConfig config = DatabaseConfig.createDefaultOrH2Config(
                "jdbc:h2:mem:trmdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE",
                "sa",
                "",
                "org.postgresql.Driver"
        );

        assertEquals("org.h2.Driver", config.getDriverClassName());
    }
}
