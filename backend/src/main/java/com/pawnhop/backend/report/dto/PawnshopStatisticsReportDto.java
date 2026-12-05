package com.pawnhop.backend.report.dto;

import java.math.BigDecimal;

public record PawnshopStatisticsReportDto(
        Integer pawnshopId,
        String name,
        Long totalLoans,
        BigDecimal totalAmount,
        Long returnedCount,
        BigDecimal returnedAmount,
        Long notReturnedCount,
        BigDecimal notReturnedAmount
) {}
