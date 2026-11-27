package com.sudhacafe.controller;

import com.sudhacafe.dto.AdminLoginRequest;
import com.sudhacafe.dto.ApiResponse;
import com.sudhacafe.dto.MenuItemRequest;
import com.sudhacafe.model.CafeOrder;
import com.sudhacafe.model.ContactMessage;
import com.sudhacafe.model.MenuItem;
import com.sudhacafe.service.AdminAuthService;
import com.sudhacafe.service.ContactService;
import com.sudhacafe.service.MenuService;
import com.sudhacafe.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Protected Admin REST Controller for managing Orders, Menu Items, Rates, and Contact Messages.
 * Base URL: /api/admin
 */
@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "*")
public class AdminController {

    private final AdminAuthService authService;
    private final MenuService menuService;
    private final OrderService orderService;
    private final ContactService contactService;

    @Autowired
    public AdminController(
            AdminAuthService authService,
            MenuService menuService,
            OrderService orderService,
            ContactService contactService) {
        this.authService = authService;
        this.menuService = menuService;
        this.orderService = orderService;
        this.contactService = contactService;
    }

    // ==================== AUTH ====================

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<Map<String, String>>> login(@Valid @RequestBody AdminLoginRequest request) {
        String token = authService.login(request.getUsername(), request.getPassword());
        Map<String, String> payload = new HashMap<>();
        payload.put("token", token);
        payload.put("username", request.getUsername().trim());
        return ResponseEntity.ok(ApiResponse.success("Login successful", payload));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            @RequestHeader(value = "X-Admin-Token", required = false) String token) {
        authService.logout(token);
        return ResponseEntity.ok(ApiResponse.success("Logged out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<Map<String, String>>> currentAdmin(
            @RequestHeader(value = "X-Admin-Token", required = false) String token) {
        String username = authService.requireValidToken(token);
        Map<String, String> payload = new HashMap<>();
        payload.put("username", username);
        return ResponseEntity.ok(ApiResponse.success("Authenticated", payload));
    }

    // ==================== DASHBOARD STATS ====================

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStats(
            @RequestHeader(value = "X-Admin-Token", required = false) String token) {
        authService.requireValidToken(token);

        List<CafeOrder> orders = orderService.getAllOrders("ALL");
        List<MenuItem> menuItems = menuService.getAllMenuItems();
        List<ContactMessage> messages = contactService.getAllMessages();

        BigDecimal totalRevenue = orders.stream()
                .filter(o -> !"CANCELLED".equalsIgnoreCase(o.getStatus()))
                .map(CafeOrder::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        long pendingOrders = orders.stream().filter(o -> "PENDING".equalsIgnoreCase(o.getStatus())).count();
        long preparingOrders = orders.stream().filter(o -> "PREPARING".equalsIgnoreCase(o.getStatus())).count();
        long readyOrders = orders.stream().filter(o -> "READY".equalsIgnoreCase(o.getStatus())).count();
        long completedOrders = orders.stream().filter(o -> "COMPLETED".equalsIgnoreCase(o.getStatus())).count();
        long availableItems = menuItems.stream().filter(i -> Boolean.TRUE.equals(i.getAvailable())).count();

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalRevenue", totalRevenue);
        stats.put("totalOrders", orders.size());
        stats.put("pendingOrders", pendingOrders);
        stats.put("preparingOrders", preparingOrders);
        stats.put("readyOrders", readyOrders);
        stats.put("completedOrders", completedOrders);
        stats.put("totalMenuItems", menuItems.size());
        stats.put("availableMenuItems", availableItems);
        stats.put("totalMessages", messages.size());

        return ResponseEntity.ok(ApiResponse.success("Dashboard stats loaded", stats));
    }

    // ==================== ORDERS MANAGEMENT ====================

    @GetMapping("/orders")
    public ResponseEntity<ApiResponse<List<CafeOrder>>> getAllOrders(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @RequestParam(name = "status", defaultValue = "ALL") String status) {
        authService.requireValidToken(token);
        return ResponseEntity.ok(ApiResponse.success("Orders fetched", orderService.getAllOrders(status)));
    }

    @PatchMapping("/orders/{id}/status")
    public ResponseEntity<ApiResponse<CafeOrder>> updateOrderStatus(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        authService.requireValidToken(token);
        CafeOrder updated = orderService.updateOrderStatus(id, body.get("status"));
        return ResponseEntity.ok(ApiResponse.success("Order status updated to " + updated.getStatus(), updated));
    }

    @DeleteMapping("/orders/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteOrder(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id) {
        authService.requireValidToken(token);
        orderService.deleteOrder(id);
        return ResponseEntity.ok(ApiResponse.success("Order deleted"));
    }

    // ==================== MENU & RATES MANAGEMENT ====================

    @GetMapping("/menu")
    public ResponseEntity<ApiResponse<List<MenuItem>>> getAdminMenu(
            @RequestHeader(value = "X-Admin-Token", required = false) String token) {
        authService.requireValidToken(token);
        return ResponseEntity.ok(ApiResponse.success("Menu fetched", menuService.getAllMenuItems()));
    }

    @PostMapping("/menu")
    public ResponseEntity<ApiResponse<MenuItem>> createMenuItem(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @Valid @RequestBody MenuItemRequest request) {
        authService.requireValidToken(token);
        MenuItem created = menuService.createMenuItem(request);
        return new ResponseEntity<>(ApiResponse.success("Menu item added successfully", created), HttpStatus.CREATED);
    }

    @PutMapping("/menu/{id}")
    public ResponseEntity<ApiResponse<MenuItem>> updateMenuItem(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id,
            @Valid @RequestBody MenuItemRequest request) {
        authService.requireValidToken(token);
        MenuItem updated = menuService.updateMenuItem(id, request);
        return ResponseEntity.ok(ApiResponse.success("Menu item updated successfully", updated));
    }

    @PatchMapping("/menu/{id}/price")
    public ResponseEntity<ApiResponse<MenuItem>> updateMenuItemPrice(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        authService.requireValidToken(token);
        Object rawPrice = body.get("price");
        if (rawPrice == null) {
            throw new IllegalArgumentException("Price is required");
        }
        BigDecimal price;
        try {
            price = new BigDecimal(rawPrice.toString());
        } catch (NumberFormatException ex) {
            throw new IllegalArgumentException("Invalid price format");
        }
        MenuItem updated = menuService.updateMenuItemPrice(id, price);
        return ResponseEntity.ok(ApiResponse.success("Price updated to ₹" + updated.getPrice(), updated));
    }

    @PatchMapping("/menu/{id}/availability")
    public ResponseEntity<ApiResponse<MenuItem>> updateMenuItemAvailability(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Boolean> body) {
        authService.requireValidToken(token);
        Boolean available = (body != null) ? body.get("available") : null;
        MenuItem updated = menuService.updateAvailability(id, available);
        return ResponseEntity.ok(ApiResponse.success(
                updated.getName() + " marked as " + (Boolean.TRUE.equals(updated.getAvailable()) ? "Available" : "Sold Out"),
                updated));
    }

    @DeleteMapping("/menu/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteMenuItem(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id) {
        authService.requireValidToken(token);
        menuService.deleteMenuItem(id);
        return ResponseEntity.ok(ApiResponse.success("Menu item deleted"));
    }

    // ==================== CONTACT MESSAGES ====================

    @GetMapping("/messages")
    public ResponseEntity<ApiResponse<List<ContactMessage>>> getMessages(
            @RequestHeader(value = "X-Admin-Token", required = false) String token) {
        authService.requireValidToken(token);
        return ResponseEntity.ok(ApiResponse.success("Messages fetched", contactService.getAllMessages()));
    }

    @DeleteMapping("/messages/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteMessage(
            @RequestHeader(value = "X-Admin-Token", required = false) String token,
            @PathVariable Long id) {
        authService.requireValidToken(token);
        contactService.deleteMessage(id);
        return ResponseEntity.ok(ApiResponse.success("Message deleted"));
    }
}
