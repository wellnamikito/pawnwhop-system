package com.pawnhop.backend.auth.config;

import com.pawnhop.backend.auth.exception.CustomAccessDeniedHandler;
import com.pawnhop.backend.auth.exception.CustomAuthenticationEntryPoint;
import com.pawnhop.backend.auth.filter.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    private final CustomAuthenticationEntryPoint customAuthenticationEntryPoint;

    private final CustomAccessDeniedHandler customAccessDeniedHandler;


    @Bean
    SecurityFilterChain filterChain(

            HttpSecurity http

    ) throws Exception {

        return http

                .csrf(csrf -> csrf.disable())

                .exceptionHandling(exception -> exception
                        .authenticationEntryPoint(customAuthenticationEntryPoint)
                        .accessDeniedHandler(customAccessDeniedHandler)
                )

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // авторизация
                        .requestMatchers("/api/auth/login")

                        .permitAll()

                        .requestMatchers("/api/auth/me")
                        .authenticated()

                        // Реестр ломбардов и владельцев ведёт регистратор.
                        // The authentication service creates JWTs only for the five
                        // domain accounts. Row visibility for an authenticated
                        // account is restricted again by PostgreSQL GRANT/RLS.
                        // Keeping the read matcher authentication-based also makes
                        // /options usable as a narrow, scope-filtered form context.
                        .requestMatchers(HttpMethod.GET, "/api/pawnshops", "/api/pawnshops/", "/api/pawnshops/**")
                        .authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/pawnshops/**", "/api/owners/**")
                        .hasRole("REGISTRAR")
                        .requestMatchers(HttpMethod.PUT, "/api/pawnshops/**", "/api/owners/**")
                        .hasRole("REGISTRAR")
                        .requestMatchers(HttpMethod.DELETE, "/api/pawnshops/**", "/api/owners/**")
                        .denyAll()
                        .requestMatchers(HttpMethod.GET, "/api/owners/**")
                        .hasAnyRole("OWNER", "CITY_ANALYST", "REGISTRAR")

                        // Оценщик-кассир оформляет клиентов, ссуды и залоги;
                        // управляющий имеет тот же операционный доступ.
                        .requestMatchers(HttpMethod.GET, "/api/clients/**", "/api/loans/**", "/api/loans/*/items/**")
                        .hasAnyRole("ASSESSOR_CASHIER", "PAWNSHOP_MANAGER")
                        .requestMatchers(HttpMethod.POST, "/api/clients/**", "/api/loans/**", "/api/loans/*/items/**")
                        .hasAnyRole("ASSESSOR_CASHIER", "PAWNSHOP_MANAGER")
                        .requestMatchers(HttpMethod.PUT, "/api/clients/**", "/api/loans/**", "/api/loans/*/items/**")
                        .hasAnyRole("ASSESSOR_CASHIER", "PAWNSHOP_MANAGER")
                        .requestMatchers(HttpMethod.DELETE, "/api/clients/**", "/api/loans/**", "/api/loans/*/items/**")
                        .denyAll()

                        // Сотрудники и должности — зона ответственности управляющего.
                        .requestMatchers(HttpMethod.GET, "/api/employees/**", "/api/positions/**")
                        .hasRole("PAWNSHOP_MANAGER")
                        .requestMatchers(HttpMethod.POST, "/api/employees/**", "/api/positions/**")
                        .hasRole("PAWNSHOP_MANAGER")
                        .requestMatchers(HttpMethod.PUT, "/api/employees/**", "/api/positions/**")
                        .hasRole("PAWNSHOP_MANAGER")
                        .requestMatchers(HttpMethod.DELETE, "/api/employees/**", "/api/positions/**")
                        .hasRole("PAWNSHOP_MANAGER")

                        // The registrar maintains the city registry and the
                        // assignment of operational accounts to workplaces.
                        // This is deliberately not exposed to operational or
                        // analytic accounts themselves.
                        .requestMatchers("/api/access-scopes/**")
                        .hasRole("REGISTRAR")

                        // The course-level partitioning status is an aggregate,
                        // read-only city analytics screen. It never exposes the
                        // laboratory tables themselves.
                        .requestMatchers(HttpMethod.GET, "/api/data-architecture/**")
                        .hasRole("CITY_ANALYST")

                        // Справочники в этой предметной модели не редактируются через UI.
                        .requestMatchers(HttpMethod.GET,
                                "/api/districts/**", "/api/owner-types/**", "/api/ownership-types/**",
                                "/api/social-statuses/**", "/api/pledge-item-types/**")
                        .hasAnyRole("ASSESSOR_CASHIER", "PAWNSHOP_MANAGER", "OWNER", "CITY_ANALYST", "REGISTRAR")
                        .requestMatchers(HttpMethod.POST, "/api/districts/**", "/api/owner-types/**", "/api/ownership-types/**",
                                "/api/social-statuses/**", "/api/pledge-item-types/**")
                        .denyAll()
                        .requestMatchers(HttpMethod.PUT, "/api/districts/**", "/api/owner-types/**", "/api/ownership-types/**",
                                "/api/social-statuses/**", "/api/pledge-item-types/**")
                        .denyAll()
                        .requestMatchers(HttpMethod.DELETE, "/api/districts/**", "/api/owner-types/**", "/api/ownership-types/**",
                                "/api/social-statuses/**", "/api/pledge-item-types/**")
                        .denyAll()

                        // Доступ к конкретному отчёту дополнительно задан аннотацией
                        // @PreAuthorize непосредственно в ReportController.
                        .requestMatchers("/api/report/**", "/api/export/**")
                        .hasAnyRole("ASSESSOR_CASHIER", "PAWNSHOP_MANAGER", "OWNER", "CITY_ANALYST")

                        // New endpoints must be assigned to a domain role explicitly.
                        .anyRequest()
                        .denyAll()

                )

                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                )

                .build();

    }

}
