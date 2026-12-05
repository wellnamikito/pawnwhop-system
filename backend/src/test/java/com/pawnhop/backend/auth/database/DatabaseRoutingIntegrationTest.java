package com.pawnhop.backend.auth.database;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
class DatabaseRoutingIntegrationTest {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void clearRoutingContext() {
        DatabaseRoutingContext.clear();
    }

    @Test
    void assessorCashierRoleShouldUseServiceAccount() {

        DatabaseRoutingContext.setRole(DatabaseRole.ASSESSOR_CASHIER);

        String currentUser = jdbcTemplate.queryForObject(
                "SELECT current_user",
                String.class
        );

        assertEquals(
                "pawnwhop_assessor_cashier",
                currentUser
        );
    }

    @Test
    void pawnshopManagerRoleShouldUseServiceAccount() {

        DatabaseRoutingContext.setRole(DatabaseRole.PAWNSHOP_MANAGER);

        String currentUser = jdbcTemplate.queryForObject(
                "SELECT current_user",
                String.class
        );

        assertEquals(
                "pawnwhop_pawnshop_manager",
                currentUser
        );
    }

    @Test
    void cityAnalystRoleShouldUseServiceAccount() {

        DatabaseRoutingContext.setRole(DatabaseRole.CITY_ANALYST);

        String currentUser = jdbcTemplate.queryForObject(
                "SELECT current_user",
                String.class
        );

        assertEquals(
                "pawnwhop_city_analyst",
                currentUser
        );
    }

    @Test
    void ownerRoleShouldUseServiceAccount() {
        DatabaseRoutingContext.setRole(DatabaseRole.OWNER);

        String currentUser = jdbcTemplate.queryForObject("SELECT current_user", String.class);

        assertEquals("pawnwhop_owner", currentUser);
    }

    @Test
    void registrarRoleShouldUseServiceAccount() {
        DatabaseRoutingContext.setRole(DatabaseRole.REGISTRAR);

        String currentUser = jdbcTemplate.queryForObject("SELECT current_user", String.class);

        assertEquals("pawnwhop_registrar", currentUser);
    }
}
