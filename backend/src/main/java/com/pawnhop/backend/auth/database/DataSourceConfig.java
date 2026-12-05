package com.pawnhop.backend.auth.database;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import javax.sql.DataSource;
import java.util.HashMap;
import java.util.Map;

@Configuration
public class DataSourceConfig {

    @Value("${spring.datasource.url}")
    private String url;

    @Value("${app.datasource.assessor-cashier.username}")
    private String assessorCashierUsername;

    @Value("${app.datasource.assessor-cashier.password}")
    private String assessorCashierPassword;

    @Value("${app.datasource.pawnshop-manager.username}")
    private String pawnshopManagerUsername;

    @Value("${app.datasource.pawnshop-manager.password}")
    private String pawnshopManagerPassword;

    @Value("${app.datasource.owner.username}")
    private String ownerUsername;

    @Value("${app.datasource.owner.password}")
    private String ownerPassword;

    @Value("${app.datasource.city-analyst.username}")
    private String cityAnalystUsername;

    @Value("${app.datasource.city-analyst.password}")
    private String cityAnalystPassword;

    @Value("${app.datasource.registrar.username}")
    private String registrarUsername;

    @Value("${app.datasource.registrar.password}")
    private String registrarPassword;


    @Bean
    public DataSource assessorCashierDataSource() {

        return createDataSource(
                assessorCashierUsername,
                assessorCashierPassword
        );
    }


    @Bean
    public DataSource pawnshopManagerDataSource() {

        return createDataSource(
                pawnshopManagerUsername,
                pawnshopManagerPassword
        );
    }


    @Bean
    public DataSource ownerDataSource() {

        return createDataSource(
                ownerUsername,
                ownerPassword
        );
    }

    @Bean
    public DataSource cityAnalystDataSource() {

        return createDataSource(
                cityAnalystUsername,
                cityAnalystPassword
        );
    }

    @Bean
    public DataSource registrarDataSource() {

        return createDataSource(
                registrarUsername,
                registrarPassword
        );
    }


    @Bean
    @Primary
    public DataSource dataSource(
            @Qualifier("assessorCashierDataSource")
            DataSource assessorCashierDataSource,

            @Qualifier("pawnshopManagerDataSource")
            DataSource pawnshopManagerDataSource,

            @Qualifier("ownerDataSource")
            DataSource ownerDataSource,

            @Qualifier("cityAnalystDataSource")
            DataSource cityAnalystDataSource,

            @Qualifier("registrarDataSource")
            DataSource registrarDataSource
    ) {

        RoleRoutingDataSource routingDataSource =
                new RoleRoutingDataSource();

        Map<Object, Object> dataSources = new HashMap<>();

        dataSources.put(
                DatabaseRole.ASSESSOR_CASHIER,
                assessorCashierDataSource
        );

        dataSources.put(
                DatabaseRole.PAWNSHOP_MANAGER,
                pawnshopManagerDataSource
        );

        dataSources.put(
                DatabaseRole.OWNER,
                ownerDataSource
        );

        dataSources.put(
                DatabaseRole.CITY_ANALYST,
                cityAnalystDataSource
        );

        dataSources.put(
                DatabaseRole.REGISTRAR,
                registrarDataSource
        );

        routingDataSource.setTargetDataSources(dataSources);

        routingDataSource.afterPropertiesSet();

        return routingDataSource;
    }


    private DataSource createDataSource(
            String username,
            String password
    ) {

        HikariDataSource dataSource =
                DataSourceBuilder.create()
                        .type(HikariDataSource.class)
                        .url(url)
                        .username(username)
                        .password(password)
                        .build();

        dataSource.setMaximumPoolSize(10);
        dataSource.setMinimumIdle(2);

        return dataSource;
    }
}
