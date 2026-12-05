package com.pawnhop.backend.service.impl;

import com.pawnhop.backend.dto.request.DictionaryRequestDto;
import com.pawnhop.backend.dto.response.DictionaryResponseDto;
import com.pawnhop.backend.entity.Position;
import com.pawnhop.backend.repository.PositionRepository;
import com.pawnhop.backend.service.PositionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PositionServiceImpl implements PositionService {

    private final PositionRepository positionRepository;

    @Override
    @Transactional(readOnly = true)
    public List<DictionaryResponseDto> getAllPositions() {
        return positionRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public DictionaryResponseDto getPositionById(Integer id) {
        return toResponse(requirePosition(id));
    }

    @Override
    @Transactional
    public DictionaryResponseDto createPosition(DictionaryRequestDto dto) {
        Position position = new Position();
        position.setTypeName(dto.getName().trim());
        return toResponse(positionRepository.save(position));
    }

    @Override
    @Transactional
    public DictionaryResponseDto updatePosition(Integer id, DictionaryRequestDto dto) {
        Position position = requirePosition(id);
        position.setTypeName(dto.getName().trim());
        return toResponse(position);
    }

    @Override
    @Transactional
    public void deletePosition(Integer id) {
        positionRepository.delete(requirePosition(id));
    }

    private Position requirePosition(Integer id) {
        return positionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Должность не найдена: " + id));
    }

    private DictionaryResponseDto toResponse(Position position) {
        return new DictionaryResponseDto(position.getId(), position.getTypeName());
    }
}
