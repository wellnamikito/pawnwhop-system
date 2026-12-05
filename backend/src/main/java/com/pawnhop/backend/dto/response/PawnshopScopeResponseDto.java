package com.pawnhop.backend.dto.response;

/** Read model for the registrar's workspace assignment register. */
public record PawnshopScopeResponseDto(
        String databaseUsername,
        String accountLabel,
        Integer pawnshopId,
        String pawnshopName
) {
}
