package com.pawnhop.backend.service;

import com.pawnhop.backend.dto.request.DictionaryRequestDto;
import com.pawnhop.backend.dto.response.DictionaryResponseDto;

import java.util.List;

/**
 * Administrative directory of employee positions.
 */
public interface PositionService {

    List<DictionaryResponseDto> getAllPositions();

    DictionaryResponseDto getPositionById(Integer id);

    DictionaryResponseDto createPosition(DictionaryRequestDto dto);

    DictionaryResponseDto updatePosition(Integer id, DictionaryRequestDto dto);

    void deletePosition(Integer id);
}
