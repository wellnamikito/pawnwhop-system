package com.pawnhop.backend.auth.database;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class DatabasePermissionsIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void clearRoutingContext() {
        DatabaseRoutingContext.clear();
    }

    @Test
    void assessorCashierShouldBeAbleToReadClients() {
        DatabaseRoutingContext.setRole(DatabaseRole.ASSESSOR_CASHIER);

        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM client",
                Integer.class
        );

        assertNotNull(count);
    }

    @Test
    void pawnshopManagerShouldBeAbleToReadClients() {
        DatabaseRoutingContext.setRole(DatabaseRole.PAWNSHOP_MANAGER);

        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM client",
                Integer.class
        );

        assertNotNull(count);
    }

    @Test
    void cityAnalystShouldBeAbleToReadPawnshops() {
        DatabaseRoutingContext.setRole(DatabaseRole.CITY_ANALYST);

        Integer count = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM pawnshop",
                Integer.class
        );

        assertNotNull(count);
    }

    @Test
    void cityAnalystShouldNotBeAbleToDeleteClient() {
        DatabaseRoutingContext.setRole(DatabaseRole.CITY_ANALYST);

        assertThrows(
                DataAccessException.class,
                () -> jdbcTemplate.update(
                        "DELETE FROM client WHERE client_id = -1"
                )
        );
    }

    @Test
    void cityAnalystShouldNotBeAbleToModifyClient() {
        DatabaseRoutingContext.setRole(DatabaseRole.CITY_ANALYST);

        assertThrows(
                DataAccessException.class,
                () -> jdbcTemplate.update(
                        "UPDATE client SET first_name = first_name WHERE client_id = -1"
                )
        );

        assertThrows(
                DataAccessException.class,
                () -> jdbcTemplate.update(
                        "INSERT INTO client (client_id) VALUES (-1)"
                )
        );
    }

}
