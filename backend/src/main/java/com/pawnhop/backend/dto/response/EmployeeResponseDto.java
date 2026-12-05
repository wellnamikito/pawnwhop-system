package com.pawnhop.backend.dto.response;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

/**
 * DTO for {@link com.pawnhop.backend.entity.Employee}
 */
@Getter
@Setter
@AllArgsConstructor
public class EmployeeResponseDto {

    @NotNull
    private Integer employeeId;

    @NotNull
    private Integer pawnshopId;

    @NotNull
    @Pattern(message = "ФИО может содержать только буквы, дефис и пробел", regexp = "^[A-Za-z\u0410-\u042F\u0430-\u044F\u0401\u0451\\- ]+$")
    private String lastName;

    @NotNull
    @Pattern(message = "ФИО может содержать только буквы, дефис и пробел", regexp = "^[A-Za-z\u0410-\u042F\u0430-\u044F\u0401\u0451\\- ]+$")
    private String firstName;

    @Pattern(message = "ФИО может содержать только буквы, дефис и пробел", regexp = "^[A-Za-z\u0410-\u042F\u0430-\u044F\u0401\u0451\\- ]+$")
    private String middleName;

    @Size(max = 100)
    @NotBlank
    private String address;

    @NotNull
    private Integer positionId;

    @Size(max = 12)
    @Pattern(message = "Телефон должен быть в формате +7XXXXXXXXXX", regexp = "^\\+7[0-9]{10}$")
    private String phone;

    @NotNull
    private LocalDate hireDate;
}
