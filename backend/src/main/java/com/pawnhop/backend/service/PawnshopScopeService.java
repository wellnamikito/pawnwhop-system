package com.pawnhop.backend.service;

import com.pawnhop.backend.dto.response.PawnshopScopeResponseDto;

import java.util.List;

public interface PawnshopScopeService {

    List<PawnshopScopeResponseDto> getPawnshopScopes();

    void assignPawnshop(String databaseUsername, Integer pawnshopId);

    void revokePawnshop(String databaseUsername, Integer pawnshopId);
}
