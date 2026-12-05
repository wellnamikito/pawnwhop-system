package com.pawnhop.backend.controller;

import com.pawnhop.backend.dto.request.DictionaryRequestDto;
import com.pawnhop.backend.dto.response.DictionaryResponseDto;
import com.pawnhop.backend.service.PositionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * The positions directory is part of the administrative employee module.
 * Access is restricted to PAWNSHOP_MANAGER in SecurityConfig.
 */
@RestController
@RequestMapping("/api/positions")
@RequiredArgsConstructor
public class PositionController {

    private final PositionService positionService;

    @GetMapping
    public List<DictionaryResponseDto> getAllPositions() {
        return positionService.getAllPositions();
    }

    @GetMapping("/{id}")
    public DictionaryResponseDto getPositionById(@PathVariable Integer id) {
        return positionService.getPositionById(id);
    }

    @PostMapping
    public DictionaryResponseDto createPosition(@Valid @RequestBody DictionaryRequestDto dto) {
        return positionService.createPosition(dto);
    }

    @PutMapping("/{id}")
    public DictionaryResponseDto updatePosition(
            @PathVariable Integer id,
            @Valid @RequestBody DictionaryRequestDto dto
    ) {
        return positionService.updatePosition(id, dto);
    }

    @DeleteMapping("/{id}")
    public void deletePosition(@PathVariable Integer id) {
        positionService.deletePosition(id);
    }
}
