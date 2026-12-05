package com.pawnhop.backend.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;

@Getter
@Setter
@Entity
@RequiredArgsConstructor
@Table(name = "employee")
public class Employee {

    private static final String phone_Domain = "^\\+7[0-9]{10}$";

    private static final String FIO_Domain = "^[A-Za-zА-Яа-яЁё\\- ]+$";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "employee_id", nullable = false)
    private Integer employeeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pawnshop_id")
    private Pawnshop pawnshop;

    @NotBlank
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Pattern(regexp = FIO_Domain, message = "ФИО может содержать только буквы, дефис и пробел")
    @Column(name = "last_name", columnDefinition = "fio_domain")
    private String lastName;

    @NotBlank
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Pattern(regexp = FIO_Domain, message = "ФИО может содержать только буквы, дефис и пробел")
    @Column(name = "first_name", columnDefinition = "fio_domain")
    private String firstName;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Pattern(regexp = FIO_Domain, message = "ФИО может содержать только буквы, дефис и пробел")
    @Column(name = "middle_name", columnDefinition = "fio_domain")
    private String middleName;

    @NotBlank
    @Size(max = 100)
    @Column(name = "address", nullable = false, length = 100)
    private String address;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "position_id")
    private Position position;

    @Size(max = 12)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Pattern(regexp = phone_Domain, message ="Телефон должен быть в формате +7XXXXXXXXXX" )
    @Column(name = "phone", columnDefinition = "phone_domain")
    private String phone;

    @NotNull
    @Column(name = "hire_date", nullable = false)
    private LocalDate hireDate;

}
