package com.pawnhop.backend.repository;

import com.pawnhop.backend.entity.Employee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, Integer> {

    @Query("""
        SELECT e
        FROM Employee e
        LEFT JOIN e.position p
        WHERE
            LOWER(CONCAT(e.lastName, ' ', e.firstName, ' ', COALESCE(e.middleName, '')))
                LIKE LOWER(CONCAT('%', :search, '%'))
            OR CAST(e.pawnshop.pawnshopId AS string)
                LIKE CONCAT('%', :search, '%')
            OR LOWER(p.typeName)
                LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(COALESCE(e.address, ''))
                LIKE LOWER(CONCAT('%', :search, '%'))
            OR LOWER(COALESCE(e.phone, ''))
                LIKE LOWER(CONCAT('%', :search, '%'))
    """)
    Page<Employee> search(
            @Param("search") String search,
            Pageable pageable
    );
}