package com.pawnhop.backend.report.dto;

public record PawnshopWithoutPledgeTypeReportDto(

        Integer pawnshopId,
        String name,
        String address,
        String phone
) {}
