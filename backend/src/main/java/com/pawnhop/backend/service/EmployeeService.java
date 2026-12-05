package com.pawnhop.backend.service;

import com.pawnhop.backend.dto.request.EmployeeRequestDto;
import com.pawnhop.backend.dto.response.EmployeeResponseDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface EmployeeService {

    List<EmployeeResponseDto> getAllEmployee();

    Page<EmployeeResponseDto> getEmployeePage(String search, Pageable pageable);

    EmployeeResponseDto createEmployee(EmployeeRequestDto dto);

    EmployeeResponseDto updateEmployee(Integer id, EmployeeRequestDto dto);

    void deleteEmployee(Integer id);
}
