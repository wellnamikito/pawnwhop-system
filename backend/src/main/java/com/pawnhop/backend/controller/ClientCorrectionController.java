package com.pawnhop.backend.controller;

import com.pawnhop.backend.dto.request.ClientCorrectionRequestDto;
import com.pawnhop.backend.report.dto.ClientEditViewDto;
import com.pawnhop.backend.report.service.ClientEditViewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Operational correction of personal client data.
 *
 * The persistence mechanism is intentionally not part of the HTTP contract:
 * callers work with a client correction, while PostgreSQL enforces scope and
 * applies the update through its editable view.
 */
@RestController
@RequestMapping("/api/clients/corrections")
@RequiredArgsConstructor
public class ClientCorrectionController {

    private final ClientEditViewService clientEditViewService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<ClientEditViewDto> getCorrections(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 50, sort = "clientId") Pageable pageable
    ) {
        return clientEditViewService.getClientsFromEditView(search, pageable);
    }

    @PutMapping("/{clientId}")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public void correctClient(
            @PathVariable Integer clientId,
            @Valid @RequestBody ClientCorrectionRequestDto request
    ) {
        clientEditViewService.updateClientThroughEditView(new ClientEditViewDto(
                clientId,
                request.lastName().trim(),
                request.firstName().trim(),
                trimToNull(request.middleName()),
                request.birthDate(),
                trimToNull(request.address()),
                trimToNull(request.phone())
        ));
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
