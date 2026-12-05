package com.pawnhop.backend.auth.exception;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;

@Component
public class CustomAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private static final Logger log = LoggerFactory.getLogger(CustomAuthenticationEntryPoint.class);

    @Override
    public void commence(
            HttpServletRequest request,
             HttpServletResponse response,
             AuthenticationException authException
    ) throws IOException, ServletException {

        log.warn("Unauthenticated request denied: method={}, requestUri={}, servletPath={}",
                request.getMethod(), request.getRequestURI(), request.getServletPath());

        response.setStatus(HttpServletResponse.SC_FORBIDDEN);

        response.setContentType(
                "application/json"
        );

        response.getWriter().write("""
                {
                  "status": 403,
                  "message": "Access denied"
                }
                """);
    }
}
