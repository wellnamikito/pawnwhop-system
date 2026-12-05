package com.pawnhop.backend.report.dto;

import java.math.BigDecimal;

public record PawnshopLoanCountReportDto(
        Integer pawnshopId,
        String name,
        Long totalLoanCount,
        BigDecimal totalLoanAmount,
        Long lastMonthLoanCount,
        BigDecimal lastMonthLoanAmount
) {}
