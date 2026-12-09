package edu.utdallas.cs4485.assessmenthelper.config;

import javax.sql.DataSource;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.jdbc.autoconfigure.ApplicationDataSourceScriptDatabaseInitializer;
import org.springframework.boot.sql.autoconfigure.init.SqlInitializationProperties;
import org.springframework.boot.sql.init.dependency.DatabaseInitializationDependencyConfigurer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.support.JdbcUtils;
import org.springframework.jdbc.support.MetaDataAccessException;

@Configuration
@EnableConfigurationProperties(SqlInitializationProperties.class)
@Import(DatabaseInitializationDependencyConfigurer.class)
public class DatabaseInitConfig {

    // A database saved to a file already has the schema and seed data, and running data.sql again would duplicate it.
    @Bean
    ApplicationDataSourceScriptDatabaseInitializer dataSourceScriptDatabaseInitializer(
            DataSource dataSource, SqlInitializationProperties properties) {
        return new ApplicationDataSourceScriptDatabaseInitializer(dataSource, properties) {
            @Override
            public boolean initializeDatabase() {
                return isEmpty(getDataSource()) && super.initializeDatabase();
            }
        };
    }

    private static boolean isEmpty(DataSource dataSource) {
        try {
            return JdbcUtils.extractDatabaseMetaData(dataSource, metaData -> {
                try (var tables = metaData.getTables(null, "PUBLIC", "%", null)) {
                    return !tables.next();
                }
            });
        } catch (MetaDataAccessException e) {
            throw new IllegalStateException("Could not check whether the database is empty.", e);
        }
    }
}
