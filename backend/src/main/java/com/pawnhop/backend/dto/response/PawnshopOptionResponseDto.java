package com.pawnhop.backend.dto.response;

/**
 * Lightweight organization reference used in operation forms and report
 * parameters. It deliberately does not expose owner or contact data.
 */
public record PawnshopOptionResponseDto(
        Integer id,
        String name
) {
}
