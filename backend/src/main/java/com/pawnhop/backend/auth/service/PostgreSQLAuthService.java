package com.pawnhop.backend.auth.service;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.*;

@Service
public class PostgreSQLAuthService {

    private static final Logger log = LoggerFactory.getLogger(PostgreSQLAuthService.class);

    @Value("${spring.datasource.url}")
    private String url;

    public String authenticate(
            String username,
            String password
    ) {

        try (Connection connection =
                     DriverManager.getConnection(
                             url,
                             username,
                             password
                     )
        ) {

            PreparedStatement statement =
                    connection.prepareStatement(
                            """
                            SELECT granted_role.rolname
                            FROM pg_auth_members membership
                            JOIN pg_roles login_role
                                ON login_role.oid = membership.member
                            JOIN pg_roles granted_role
                                ON granted_role.oid = membership.roleid
                            WHERE login_role.rolname = current_user
                            AND granted_role.rolname IN (
                                'assessor_cashier_role',
                                'pawnshop_manager_role',
                                'owner_role',
                                'city_analyst_role',
                                'registrar_role'
                            )
                            ORDER BY CASE granted_role.rolname
                                WHEN 'assessor_cashier_role' THEN 1
                                WHEN 'pawnshop_manager_role' THEN 2
                                WHEN 'owner_role' THEN 3
                                WHEN 'city_analyst_role' THEN 4
                                WHEN 'registrar_role' THEN 5
                            END
                            """
                    );

            ResultSet result = statement.executeQuery();

            if (result.next()) {

                String postgresRole =
                        result.getString("rolname");

                return switch (postgresRole) {

                    case "assessor_cashier_role" ->
                            "ASSESSOR_CASHIER";

                    case "pawnshop_manager_role" ->
                            "PAWNSHOP_MANAGER";

                    case "owner_role" -> "OWNER";

                    case "city_analyst_role" ->
                            "CITY_ANALYST";

                    case "registrar_role" -> "REGISTRAR";

                    default ->
                            throw new BadCredentialsException(
                                    "User has no valid role"
                            );
                };
            }

            log.warn("PostgreSQL account '{}' authenticated but has no Pawnhop domain role", username);
            throw new BadCredentialsException("User has no valid role");

        } catch (SQLException e) {

            log.warn("PostgreSQL authentication failed for account '{}': sqlState={}, message={}",
                    username, e.getSQLState(), e.getMessage());

            throw new BadCredentialsException(
                    "Invalid username or password"
            );
        }
    }
}
