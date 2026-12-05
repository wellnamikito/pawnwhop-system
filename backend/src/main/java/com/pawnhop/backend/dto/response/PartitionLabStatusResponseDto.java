package com.pawnhop.backend.dto.response;

import java.time.OffsetDateTime;

/** Safe aggregate status of the laboratory partition copies. */
public record PartitionLabStatusResponseDto(
        long sourceRows,
        long rangeRows,
        long listRows,
        long baselineRows,
        OffsetDateTime refreshedAt
) {
}
