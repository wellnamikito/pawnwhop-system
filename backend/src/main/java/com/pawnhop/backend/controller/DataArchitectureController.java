package com.pawnhop.backend.controller;

import com.pawnhop.backend.dto.response.PartitionLabStatusResponseDto;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.OffsetDateTime;

/**
 * Read-only technical report for the course project.
 *
 * The endpoint invokes a narrowly granted PostgreSQL function. The city
 * analyst receives aggregate freshness/count data only, never rows from the
 * laboratory copies and never the ability to refresh or alter them.
 */
@RestController
@RequestMapping("/api/data-architecture")
@RequiredArgsConstructor
public class DataArchitectureController {

    private final JdbcTemplate jdbcTemplate;

    @GetMapping("/partitioning")
    @PreAuthorize("hasRole('CITY_ANALYST')")
    public PartitionLabStatusResponseDto getPartitioningStatus() {
        PartitionLabStatusResponseDto status = jdbcTemplate.query(
                "SELECT * FROM public.get_partition_lab_status()",
                resultSet -> resultSet.next()
                        ? new PartitionLabStatusResponseDto(
                        resultSet.getLong("source_rows"),
                        resultSet.getLong("range_rows"),
                        resultSet.getLong("list_rows"),
                        resultSet.getLong("baseline_rows"),
                        resultSet.getObject("refreshed_at", OffsetDateTime.class)
                )
                        : null
        );

        if (status == null) {
            throw new IllegalArgumentException(
                    "Учебные витрины ещё не обновлены. Выполните refresh_partition_lab_data() от имени владельца базы данных."
            );
        }

        return status;
    }
}
