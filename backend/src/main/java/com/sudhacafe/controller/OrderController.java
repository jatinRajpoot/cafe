package com.sudhacafe.controller;

import com.sudhacafe.dto.ApiResponse;
import com.sudhacafe.dto.OrderRequest;
import com.sudhacafe.model.CafeOrder;
import com.sudhacafe.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Public REST Controller for customer order placement and status tracking.
 * Base URL: /api/orders
 */
@RestController
@RequestMapping("/api/orders")
@CrossOrigin(origins = "*")
public class OrderController {

    private final OrderService orderService;

    @Autowired
    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CafeOrder>> placeOrder(@Valid @RequestBody OrderRequest request) {
        CafeOrder saved = orderService.createOrder(request);
        return new ResponseEntity<>(
                ApiResponse.success("Order placed successfully! Your order number is " + saved.getOrderNumber(), saved),
                HttpStatus.CREATED
        );
    }

    @GetMapping("/track/{orderNumber}")
    public ResponseEntity<ApiResponse<CafeOrder>> trackOrder(@PathVariable String orderNumber) {
        CafeOrder order = orderService.getOrderByNumber(orderNumber);
        return ResponseEntity.ok(ApiResponse.success("Order found", order));
    }
}
