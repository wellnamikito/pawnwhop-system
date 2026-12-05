package com.pawnhop.backend.service.impl;

import com.pawnhop.backend.dto.response.PawnshopScopeResponseDto;
import com.pawnhop.backend.service.PawnshopScopeService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

/** Registrar-only management of role-to-pawnshop assignments. */
@Service
@RequiredArgsConstructor
public class PawnshopScopeServiceImpl implements PawnshopScopeService {

    public static final String ASSESSOR_CASHIER = "pawnwhop_assessor_cashier";
    public static final String PAWNSHOP_MANAGER = "pawnwhop_pawnshop_manager";
    public static final String OWNER = "pawnwhop_owner";

    private static final Map<String, String> ACCOUNT_LABELS = Map.of(
            ASSESSOR_CASHIER, "Оценщик-кассир",
            PAWNSHOP_MANAGER, "Управляющий ломбардом",
            OWNER, "Владелец"
    );

    private final JdbcTemplate jdbcTemplate;

    @Override
    @Transactional(readOnly = true)
    public List<PawnshopScopeResponseDto> getPawnshopScopes() {
        return jdbcTemplate.query("""
                SELECT scope.database_username, scope.pawnshop_id, pawnshop.name
                FROM app_user_pawnshop_scope scope
                JOIN pawnshop ON pawnshop.pawnshop_id = scope.pawnshop_id
                WHERE scope.database_username IN (?, ?, ?)
                ORDER BY scope.database_username, pawnshop.name
                """, (resultSet, rowNumber) -> {
            String username = resultSet.getString("database_username");
            return new PawnshopScopeResponseDto(
                    username,
                    ACCOUNT_LABELS.get(username),
                    resultSet.getInt("pawnshop_id"),
                    resultSet.getString("name")
            );
        }, ASSESSOR_CASHIER, PAWNSHOP_MANAGER, OWNER);
    }

    @Override
    @Transactional
    public void assignPawnshop(String databaseUsername, Integer pawnshopId) {
        requireSupportedAccount(databaseUsername);
        jdbcTemplate.update("""
                INSERT INTO app_user_pawnshop_scope (database_username, pawnshop_id)
                VALUES (?, ?)
                ON CONFLICT DO NOTHING
                """, databaseUsername, pawnshopId);
    }

    @Override
    @Transactional
    public void revokePawnshop(String databaseUsername, Integer pawnshopId) {
        requireSupportedAccount(databaseUsername);
        jdbcTemplate.update("""
                DELETE FROM app_user_pawnshop_scope
                WHERE database_username = ? AND pawnshop_id = ?
                """, databaseUsername, pawnshopId);
    }

    private void requireSupportedAccount(String databaseUsername) {
        if (!ACCOUNT_LABELS.containsKey(databaseUsername)) {
            throw new IllegalArgumentException("Можно назначать только оценщика-кассира, управляющего или владельца.");
        }
    }
}
