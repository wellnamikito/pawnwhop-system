package com.pawnhop.backend.auth.database;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest
class DatabaseRolesIntegrationTest {

    @Autowired
    @Qualifier("assessorCashierDataSource")
    private javax.sql.DataSource assessorCashierDataSource;

    private JdbcTemplate jdbcTemplate;

    @Autowired
    void setUpJdbcTemplate(
            @Qualifier("assessorCashierDataSource")
            javax.sql.DataSource dataSource
    ) {
        this.jdbcTemplate = new JdbcTemplate(dataSource);
    }

    @AfterEach
    void clearRoutingContext() {
        DatabaseRoutingContext.clear();
    }

    @Test
    void usersShouldHaveCorrectRoles() {

        Map<String, String> roles = jdbcTemplate.query(
                """
                SELECT
                    member.rolname AS user_name,
                    role.rolname AS granted_role
                FROM pg_auth_members am
                JOIN pg_roles member
                    ON member.oid = am.member
                JOIN pg_roles role
                    ON role.oid = am.roleid
                WHERE member.rolname IN (
                    'pawnwhop_assessor_cashier',
                    'pawnwhop_pawnshop_manager',
                    'pawnwhop_owner',
                    'pawnwhop_city_analyst',
                    'pawnwhop_registrar'
                )
                """,
                rs -> {
                    Map<String, String> result =
                            new java.util.HashMap<>();

                    while (rs.next()) {
                        result.put(
                                rs.getString("user_name"),
                                rs.getString("granted_role")
                        );
                    }

                    return result;
                }
        );

        assertEquals(
                "assessor_cashier_role",
                roles.get("pawnwhop_assessor_cashier")
        );

        assertEquals(
                "pawnshop_manager_role",
                roles.get("pawnwhop_pawnshop_manager")
        );

        assertEquals(
                "owner_role",
                roles.get("pawnwhop_owner")
        );

        assertEquals(
                "city_analyst_role",
                roles.get("pawnwhop_city_analyst")
        );

        assertEquals(
                "registrar_role",
                roles.get("pawnwhop_registrar")
        );
    }

    @Test
    void rowLevelSecurityShouldBeEnabled() {

        Integer count = jdbcTemplate.queryForObject(
                """
                SELECT count(*)
                FROM pg_tables
                WHERE schemaname = 'public'
                  AND tablename IN (
                    'pawnshop',
                    'owners',
                    'client',
                    'loan',
                    'loan_item',
                    'district',
                    'owner_type',
                    'ownership_type',
                    'social_status',
                    'pledge_item_type',
                    'employee',
                    'position'
                  )
                  AND rowsecurity = true
                """,
                Integer.class
        );

        assertEquals(12, count);
    }

    @Test
    void rowLevelSecurityShouldBeForced() {

        Integer count = jdbcTemplate.queryForObject(
                """
                SELECT count(*)
                FROM pg_class c
                JOIN pg_namespace n
                    ON n.oid = c.relnamespace
                WHERE n.nspname = 'public'
                  AND c.relname IN (
                    'pawnshop',
                    'owners',
                    'client',
                    'loan',
                    'loan_item',
                    'district',
                    'owner_type',
                    'ownership_type',
                    'social_status',
                    'pledge_item_type',
                    'employee',
                    'position'
                  )
                  AND c.relforcerowsecurity = true
                """,
                Integer.class
        );

        assertEquals(12, count);
    }
}
