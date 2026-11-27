package com.sudhacafe.service;

import com.sudhacafe.dto.OrderItemRequest;
import com.sudhacafe.dto.OrderRequest;
import com.sudhacafe.exception.ResourceNotFoundException;
import com.sudhacafe.model.CafeOrder;
import com.sudhacafe.model.MenuItem;
import com.sudhacafe.model.OrderItem;
import com.sudhacafe.repository.CafeOrderRepository;
import com.sudhacafe.repository.MenuItemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

@Service
@Transactional
public class OrderService {

    private static final Set<String> VALID_STATUSES = Set.of(
            "PENDING", "PREPARING", "READY", "COMPLETED", "CANCELLED"
    );

    private final CafeOrderRepository orderRepository;
    private final MenuItemRepository menuItemRepository;

    @Autowired
    public OrderService(CafeOrderRepository orderRepository, MenuItemRepository menuItemRepository) {
        this.orderRepository = orderRepository;
        this.menuItemRepository = menuItemRepository;
    }

    public CafeOrder createOrder(OrderRequest request) {
        String normalizedType = request.getOrderType() == null ? "DINE_IN" : request.getOrderType().trim().toUpperCase();
        if (!normalizedType.equals("DINE_IN") && !normalizedType.equals("TAKEAWAY")) {
            normalizedType = "DINE_IN";
        }

        CafeOrder order = new CafeOrder();
        order.setOrderNumber(generateOrderNumber());
        order.setCustomerName(request.getCustomerName().trim());
        order.setCustomerPhone(request.getCustomerPhone().trim());
        order.setOrderType(normalizedType);
        order.setTableNumber(request.getTableNumber() != null ? request.getTableNumber().trim() : "");
        order.setNotes(request.getNotes() != null ? request.getNotes().trim() : "");
        order.setStatus("PENDING");

        BigDecimal total = BigDecimal.ZERO;
        for (OrderItemRequest itemReq : request.getItems()) {
            MenuItem menuItem = menuItemRepository.findById(itemReq.getMenuItemId())
                    .orElseThrow(() -> new ResourceNotFoundException("Menu item not found: ID " + itemReq.getMenuItemId()));

            if (!Boolean.TRUE.equals(menuItem.getAvailable())) {
                throw new IllegalArgumentException(menuItem.getName() + " is currently sold out.");
            }

            OrderItem orderItem = new OrderItem(
                    menuItem.getId(),
                    menuItem.getName(),
                    menuItem.getPrice(),
                    itemReq.getQuantity()
            );
            order.addItem(orderItem);
            total = total.add(orderItem.getSubtotal());
        }

        order.setTotalAmount(total);
        return orderRepository.save(order);
    }

    @Transactional(readOnly = true)
    public List<CafeOrder> getAllOrders(String status) {
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status.trim())) {
            return orderRepository.findAllByOrderByCreatedAtDesc();
        }
        return orderRepository.findByStatusIgnoreCaseOrderByCreatedAtDesc(status.trim().toUpperCase());
    }

    @Transactional(readOnly = true)
    public CafeOrder getOrderByNumber(String orderNumber) {
        if (orderNumber == null || orderNumber.isBlank()) {
            throw new IllegalArgumentException("Order number is required");
        }
        return orderRepository.findByOrderNumberIgnoreCase(orderNumber.trim())
                .orElseThrow(() -> new ResourceNotFoundException("No order found with number: " + orderNumber.trim()));
    }

    public CafeOrder updateOrderStatus(Long id, String status) {
        if (status == null || status.isBlank()) {
            throw new IllegalArgumentException("Status is required");
        }
        String normalized = status.trim().toUpperCase();
        if (!VALID_STATUSES.contains(normalized)) {
            throw new IllegalArgumentException("Invalid status: " + status);
        }

        CafeOrder order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order with ID " + id + " not found"));
        order.setStatus(normalized);
        return orderRepository.save(order);
    }

    public void deleteOrder(Long id) {
        if (!orderRepository.existsById(id)) {
            throw new ResourceNotFoundException("Order with ID " + id + " not found");
        }
        orderRepository.deleteById(id);
    }

    private String generateOrderNumber() {
        long count = orderRepository.count() + 1001;
        String candidate = "SC-" + count;
        while (orderRepository.findByOrderNumberIgnoreCase(candidate).isPresent()) {
            candidate = "SC-" + ThreadLocalRandom.current().nextInt(1000, 9999);
        }
        return candidate;
    }
}
