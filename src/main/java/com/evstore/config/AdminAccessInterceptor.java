package com.evstore.config;

import java.io.IOException;
import java.util.Optional;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import com.evstore.model.Customer;
import com.evstore.repository.CustomerRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/**
 * Only ADMIN accounts may use the inventory-management endpoints:
 *  - everything under /api/admin/
 *  - the write methods of the older catalog API (POST /api/vehicles,
 *    PUT and DELETE /api/vehicles/{id}), which could otherwise be used to
 *    bypass the admin check.
 * Customer-facing calls such as reviews (/api/vehicles/{id}/reviews) are untouched.
 */
@Component
public class AdminAccessInterceptor implements HandlerInterceptor {

    private static final Pattern CATALOG_WRITE_PATH = Pattern.compile("^/api/vehicles(/[^/]+)?/?$");

    private final CustomerRepository customerRepo;

    public AdminAccessInterceptor(CustomerRepository customerRepo) {
        this.customerRepo = customerRepo;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {

        if (!requiresAdmin(request)) {
            return true;
        }

        HttpSession session = request.getSession(false);
        Customer sessionCustomer = session == null ? null
                : (Customer) session.getAttribute("LOGGED_IN_CUSTOMER");
        if (sessionCustomer == null) {
            return deny(response, HttpStatus.UNAUTHORIZED, "Please sign in as an administrator.");
        }

        // check the role in the database so a role change applies without signing in again
        Optional<Customer> current = customerRepo.findById(sessionCustomer.getId());
        if (current.isEmpty() || !current.get().isAdmin()) {
            return deny(response, HttpStatus.FORBIDDEN, "Administrator access is required.");
        }
        return true;
    }

    private boolean requiresAdmin(HttpServletRequest request) {
        String path = request.getRequestURI();
        if (path.equals("/api/admin") || path.startsWith("/api/admin/")) {
            return true;
        }
        String method = request.getMethod();
        boolean readOnly = "GET".equals(method) || "HEAD".equals(method) || "OPTIONS".equals(method);
        return !readOnly && CATALOG_WRITE_PATH.matcher(path).matches();
    }

    private boolean deny(HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType("application/json");
        response.getWriter().write("{\"error\":\"" + message + "\"}");
        return false;
    }
}
