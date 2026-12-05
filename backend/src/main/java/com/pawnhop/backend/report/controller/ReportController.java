package com.pawnhop.backend.report.controller;

import com.pawnhop.backend.report.dto.*;
import com.pawnhop.backend.report.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/report")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/loans-by-pawnshop/{pawnshopId}")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<LoansByPawnshopReportDto> findLoansByPawnshop(
            @PathVariable Integer pawnshopId,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindLoansByPawnshop(pawnshopId,pageable);
    }

    @GetMapping("/loans-items-by-type/{itemTypeId}")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<LoanItemsByTypeReportDto> findLoanItemsByType(
            @PathVariable Integer itemTypeId,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindLoanItemsByType(itemTypeId, pageable);
    }

    @GetMapping("/loans/period")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<LoansByPeriodReportDto> findLoansByPeriod(
            @RequestParam LocalDate startDate,
            @RequestParam LocalDate endDate,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindLoansByPeriod(startDate, endDate, pageable);
    }

    @GetMapping("/loans/overdue")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<OverdueLoanReportDto> findOverdueLoans(
            @RequestParam LocalDate reportDate,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindOverdueLoans(reportDate, pageable);
    }

    @GetMapping("/pawnshops")
    @PreAuthorize("hasAnyRole('OWNER', 'CITY_ANALYST')")
    public Page<PawnshopFullReportDto> findAllPawnshopsReport(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindAllPawnshopsReport(pageable);
    }

    @GetMapping("/loans")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<AllLoansReportDto> findAllLoansReport(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindAllLoansReport(pageable);
    }

    @GetMapping("/loan-items")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<LoanItemFullReportDto> findAllLoanItemsReport(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindAllLoanItemsReport(pageable);
    }

    @GetMapping("/pawnshops-with-loans")
    @PreAuthorize("hasAnyRole('OWNER', 'CITY_ANALYST')")
    public Page<PawnshopWithLoansReportDto> findAllPawnshopsWithLoans(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindAllPawnshopsWithLoans(pageable);
    }

    @GetMapping("/clients-with-loans")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<ClientWithLoansReportDto> findAllClientsWithLoans(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindAllClientsWithLoans(pageable);
    }

    @GetMapping("/clients-without-loans")
    @PreAuthorize("hasRole('CITY_ANALYST')")
    public Page<ClientWithoutLoansReportDto> findAllClientsWithoutLoans(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindAllClientsWithoutLoans(pageable);
    }

    @GetMapping("/statistics/loans-count")
    @PreAuthorize("hasAnyRole('OWNER', 'CITY_ANALYST')")
    public Page<PawnshopLoanCountReportDto> countLoansByPawnshop(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getCountLoansByPawnshop(pageable);
    }

    @GetMapping("/statistics/pawnshop/{pawnshopId}")
    @PreAuthorize("hasAnyRole('PAWNSHOP_MANAGER', 'OWNER')")
    public List<PawnshopLoanStatisticsReportDto> getPawnshopLoanStatistics(
            @PathVariable Integer pawnshopId
    ){
        return reportService.getPawnshopLoanStatistic(pawnshopId);
    }

    @GetMapping("/statistics/pledge-type-mask")
    @PreAuthorize("hasAnyRole('OWNER', 'CITY_ANALYST')")
    public Page<PawnshopAverageLoanReportDto> getLoanAverageByPledgeTypeMask(
            @RequestParam String itemTypeMask,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getLoanAverageByPledgeTypeMask(
                "%" + itemTypeMask + "%",
                pageable
        );
    }

    @GetMapping("/clients/{clientId}/loans/statistics")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public List<ClientLoanStatisticsReportDto> getClientLoanStatistics(
            @PathVariable Integer clientId
    ){

        return reportService.getClientLoanStatistics(clientId);
    }

    @GetMapping("/clients/multiple-loans")
    @PreAuthorize("hasRole('PAWNSHOP_MANAGER')")
    public Page<ClientMultipleLoansReportDto> getClientsWithMultipleLoans(
            @RequestParam LocalDate dateFrom,
            @RequestParam LocalDate dateTo,
            @PageableDefault(size = 50) Pageable pageable
    ) {
        return reportService.getFindClientWithMultipleLoans(dateFrom, dateTo, pageable);
    }

    @GetMapping("/pawnshops/pledge-value")
    @PreAuthorize("hasAnyRole('OWNER', 'CITY_ANALYST')")
    public Page<PawnshopPledgeValueReportDto> getPawnshopsByDistrictWithMinPledgeValue(
            @RequestParam Integer districtId,
            @RequestParam BigDecimal minTotalValue,
            @PageableDefault(size = 50) Pageable pageable
    ){
        // `amount_domain` is strictly positive, while a user naturally enters
        // zero to mean "all pawnshops in this district". Use the smallest
        // valid threshold so that the database constraint never becomes a
        // misleading access error in the interface.
        BigDecimal effectiveMinTotalValue = minTotalValue.signum() <= 0
                ? new BigDecimal("0.01")
                : minTotalValue;

        return reportService.getFindPawnshopsByDistrictWithMinPledgeValue(
                districtId,
                effectiveMinTotalValue,
                pageable
        );
    }

    @GetMapping("/pawnshops/above-average-loans")
    @PreAuthorize("hasRole('CITY_ANALYST')")
    public Page<PawnshopAboveAverageLoanReportDto> getPawnshopsWithAboveAverageLoanAmount(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindPawnshopsWithAboveAverageLoanAmount(pageable);
    }

    @GetMapping("/clients/by-pledge-item-type/{itemTypeId}")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<ClientByPledgeTypeReportDto> findClientsByPledgeItemType(
            @PathVariable Integer itemTypeId,
            @RequestParam LocalDate dateFrom,
            @RequestParam LocalDate dateTo,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindClientsByPledgeItemType(itemTypeId, dateFrom, dateTo, pageable);
    }

    @GetMapping("/pawnshops/inactive")
    @PreAuthorize("hasAnyRole('OWNER', 'CITY_ANALYST')")
    public Page<PawnshopWithoutPledgeTypeReportDto> findInactivePawnshops(
            @RequestParam LocalDate dateFrom,
            @RequestParam LocalDate dateTo,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindInactivePawnshops(dateFrom, dateTo, pageable);
    }

    @GetMapping("/loans/open-due")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public List<PawnshopLoanStatisticsReportDto> findOpenLoansDueInPeriod(
            @RequestParam Integer pawnshopId,
            @RequestParam LocalDate dateFrom,
            @RequestParam LocalDate dateTo
    ) {
        return reportService.getOpenLoansDueInPeriod(pawnshopId, dateFrom, dateTo);
    }

    @GetMapping("/loans/statuses")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<LoanStatusReportDto> findLoanStatuses(
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindLoanStatuses(pageable);
    }

    @GetMapping("/pawnshops/loan-share")
    @PreAuthorize("hasRole('CITY_ANALYST')")
    public List<PawnshopLoanShareReportDto> findPawnshopLoanShare(){
        return reportService.getFindPawnshopLoanShare();
    }

    @GetMapping("/pawnshops/loan-statistics")
    @PreAuthorize("hasAnyRole('PAWNSHOP_MANAGER', 'OWNER', 'CITY_ANALYST')")
    public List<PawnshopStatisticsReportDto> findPawnshopLoanStatistics(){
        return reportService.getFindPawnshopLoanStatistics();
    }

    @GetMapping("/loans/problematic")
    @PreAuthorize("hasAnyRole('ASSESSOR_CASHIER', 'PAWNSHOP_MANAGER')")
    public Page<ProblematicLoanReportDto> findProblematicLoans(
            @RequestParam BigDecimal largeAmountThreshold,
            @PageableDefault(size = 50) Pageable pageable
    ){
        return reportService.getFindProblematicLoans(largeAmountThreshold, pageable);
    }
}
