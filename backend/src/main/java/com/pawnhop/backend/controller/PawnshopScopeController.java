package com.pawnhop.backend.controller;

import com.pawnhop.backend.dto.request.PawnshopScopeRequestDto;
import com.pawnhop.backend.dto.response.PawnshopScopeResponseDto;
import com.pawnhop.backend.service.PawnshopScopeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Registrar-only administration of cashier, manager and owner pawnshop scopes. */
@RestController
@RequestMapping("/api/access-scopes/pawnshops")
@RequiredArgsConstructor
public class PawnshopScopeController {

    private final PawnshopScopeService pawnshopScopeService;

    @GetMapping
    public List<PawnshopScopeResponseDto> getPawnshopScopes() {
        return pawnshopScopeService.getPawnshopScopes();
    }

    @PostMapping
    public void assignPawnshop(@Valid @RequestBody PawnshopScopeRequestDto request) {
        pawnshopScopeService.assignPawnshop(request.databaseUsername(), request.pawnshopId());
    }

    @DeleteMapping("/{pawnshopId}")
    public void revokePawnshop(
            @PathVariable Integer pawnshopId,
            @RequestParam String databaseUsername
    ) {
        pawnshopScopeService.revokePawnshop(databaseUsername, pawnshopId);
    }
}
