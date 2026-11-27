package com.sudhacafe.service;

import com.sudhacafe.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple token-based authentication service for the Cafe Admin Panel.
 */
@Service
public class AdminAuthService {

    private final String adminUsername;
    private final String adminPassword;
    private final Map<String, String> activeTokens = new ConcurrentHashMap<>();

    public AdminAuthService(
            @Value("${app.admin.username:admin}") String adminUsername,
            @Value("${app.admin.password:admin123}") String adminPassword) {
        this.adminUsername = adminUsername;
        this.adminPassword = adminPassword;
    }

    public String login(String username, String password) {
        if (username == null || password == null
                || !adminUsername.equals(username.trim())
                || !adminPassword.equals(password)) {
            throw new UnauthorizedException("Invalid admin username or password");
        }
        String token = UUID.randomUUID().toString();
        activeTokens.put(token, adminUsername);
        return token;
    }

    public String requireValidToken(String token) {
        if (token == null || token.isBlank() || !activeTokens.containsKey(token.trim())) {
            throw new UnauthorizedException("Admin session expired or missing. Please log in again.");
        }
        return activeTokens.get(token.trim());
    }

    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            activeTokens.remove(token.trim());
        }
    }
}
