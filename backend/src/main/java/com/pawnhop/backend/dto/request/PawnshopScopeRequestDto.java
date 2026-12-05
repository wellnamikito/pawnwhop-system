package com.pawnhop.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** Assignment of a PostgreSQL role account to a pawnshop portfolio. */
public record PawnshopScopeRequestDto(
        @NotBlank String databaseUsername,
        @NotNull Integer pawnshopId
) {
}
