package com.pawnhop.backend.auth.exception;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class CustomAccessDeniedHandler implements AccessDeniedHandler {


    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException
    ) throws IOException, ServletException {

        // The caller has a valid JWT but is not entitled to this resource.
        // Returning 401 made the frontend present a misleading "login failed"
        // message and forced users to re-authenticate for an ordinary role
        // restriction. 403 is the correct HTTP contract for this state.
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);

        response.setContentType(
                "application/json"
        );

        response.getWriter().write(
                """
                        {
                        "status": 403,
                        "message": "Access denied for the current role"
                        }
                   """
        );
    }
}
