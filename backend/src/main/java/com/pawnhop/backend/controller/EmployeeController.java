package com.pawnhop.backend.controller;

import com.pawnhop.backend.dto.request.EmployeeRequestDto;
import com.pawnhop.backend.dto.response.EmployeeResponseDto;
import com.pawnhop.backend.entity.Employee;
import com.pawnhop.backend.service.EmployeeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/employees")
@RequiredArgsConstructor
public class EmployeeController {

    private final EmployeeService employeeService;

    // GET /api/employee
    @GetMapping
    public List<EmployeeResponseDto> getAllEmployee(){
        return employeeService.getAllEmployee();
    }

    // GET /api/employee/page
    @GetMapping("/page")
    public Page<EmployeeResponseDto> getEmployeeById(
            @RequestParam(required = false) String search,
            @PageableDefault(size = 50, sort = "employeeId")
            Pageable pageable
    ){
        return employeeService.getEmployeePage(search, pageable);
    }

    // POST /api/employees
    @PostMapping
    public EmployeeResponseDto createEmployee(
            @Valid @RequestBody EmployeeRequestDto dto
    ){
        return employeeService.createEmployee(dto);
    }

    // PUT /api/clietns/{employeeId}
    @PutMapping("/{id}")
    public EmployeeResponseDto updateEmployee(
            @PathVariable Integer id,
            @Valid @RequestBody EmployeeRequestDto dto
    ){
        return employeeService.updateEmployee(id, dto);
    }

    // DELETE /api/employees/{employeeId}
    @DeleteMapping("/{id}")
    public void deleteEmployee(
            @PathVariable Integer id
    ){
        employeeService.deleteEmployee(id);
    }
}
