package com.pawnhop.backend.service.impl;

import com.pawnhop.backend.dto.request.EmployeeRequestDto;
import com.pawnhop.backend.dto.response.EmployeeResponseDto;
import com.pawnhop.backend.entity.Employee;
import com.pawnhop.backend.entity.Pawnshop;
import com.pawnhop.backend.entity.Position;
import com.pawnhop.backend.repository.EmployeeRepository;
import com.pawnhop.backend.repository.PawnshopRepo;
import com.pawnhop.backend.repository.PositionRepository;
import com.pawnhop.backend.service.EmployeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class EmployeeServiceImpl implements EmployeeService {

    private final EmployeeRepository employeeRepository;

    private final PositionRepository positionRepository;

    private final PawnshopRepo pawnshopRepo;


    @Override
    @Transactional(readOnly = true)
    public List<EmployeeResponseDto> getAllEmployee() {
        return employeeRepository.findAll()
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public Page<EmployeeResponseDto> getEmployeePage(String search, Pageable pageable) {
        if(search == null || search.isBlank()){
            return employeeRepository.findAll(pageable)
                    .map(this::mapToResponse);
        }

        return employeeRepository.search(search.trim(), pageable)
                .map(this::mapToResponse);
    }

    @Override
    @Transactional
    public EmployeeResponseDto createEmployee(EmployeeRequestDto dto) {

        Position position = positionRepository
                .findById(dto.getPositionId())
                .orElseThrow(() ->
                        new RuntimeException("Должность не найдена")
                );

        Pawnshop pawnshop = pawnshopRepo
                .findById(dto.getPawnshopId())
                .orElseThrow(() ->
                    new RuntimeException("Ломбард не найден")
                );

        Employee employee = new Employee();

        employee.setPawnshop(pawnshop);
        employee.setLastName(dto.getLastName());
        employee.setFirstName(dto.getFirstName());
        employee.setMiddleName(dto.getMiddleName());
        employee.setAddress(dto.getAddress());
        employee.setPosition(position);
        employee.setPhone(dto.getPhone());
        employee.setHireDate(dto.getHireDate());

        Employee savedEmployee = employeeRepository.save(employee);

        return mapToResponse(savedEmployee);
    }

    @Override
    @Transactional
    public EmployeeResponseDto updateEmployee(Integer id, EmployeeRequestDto dto) {

        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() ->
                    new RuntimeException("Сотрудник не найден")
                );

        Position position = positionRepository
                .findById(dto.getPositionId())
                .orElseThrow(() ->
                        new RuntimeException("Должность не найдена")
                );

        Pawnshop pawnshop = pawnshopRepo
                .findById(dto.getPawnshopId())
                .orElseThrow(() ->
                        new RuntimeException("Ломбард не найден")
                );

        employee.setPawnshop(pawnshop);
        employee.setLastName(dto.getLastName());
        employee.setFirstName(dto.getFirstName());
        employee.setMiddleName(dto.getMiddleName());
        employee.setAddress(dto.getAddress());
        employee.setPosition(position);
        employee.setPhone(dto.getPhone());
        employee.setHireDate(dto.getHireDate());

        return mapToResponse(employee);

    }

    @Override
    @Transactional
    public void deleteEmployee(Integer id) {

        if(!employeeRepository.existsById(id)){
            throw new RuntimeException("Сотрудник не найден");
        }

        employeeRepository.deleteById(id);
    }

    private EmployeeResponseDto mapToResponse(Employee employee){

        return new EmployeeResponseDto(
                employee.getEmployeeId(),

                employee.getPawnshop().getPawnshopId(),

                employee.getLastName(),

                employee.getFirstName(),

                employee.getMiddleName(),

                employee.getAddress(),

                employee.getPosition().getId(),

                employee.getPhone(),

                employee.getHireDate()
        );
    }
}
