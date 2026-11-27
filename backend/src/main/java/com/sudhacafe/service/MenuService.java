package com.sudhacafe.service;

import com.sudhacafe.dto.MenuItemRequest;
import com.sudhacafe.exception.ResourceNotFoundException;
import com.sudhacafe.model.MenuItem;
import com.sudhacafe.repository.MenuItemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Service class handling business logic for Menu items.
 */
@Service
@Transactional(readOnly = true)
public class MenuService {

    private final MenuItemRepository menuItemRepository;

    @Autowired
    public MenuService(MenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    public List<MenuItem> getAllMenuItems() {
        return menuItemRepository.findAll();
    }

    public MenuItem getMenuItemById(Long id) {
        return menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Menu item with ID " + id + " not found"));
    }

    public List<MenuItem> getMenuItemsByCategory(String category) {
        if (category == null || category.trim().isEmpty() || "All".equalsIgnoreCase(category)) {
            return getAllMenuItems();
        }
        return menuItemRepository.findByCategoryIgnoreCase(category.trim());
    }

    public List<MenuItem> searchMenuItems(String query) {
        if (query == null || query.trim().isEmpty()) {
            return getAllMenuItems();
        }
        return menuItemRepository.searchMenuItems(query.trim());
    }

    @Transactional
    public MenuItem saveMenuItem(MenuItem menuItem) {
        return menuItemRepository.save(menuItem);
    }

    @Transactional
    public MenuItem createMenuItem(MenuItemRequest request) {
        MenuItem item = new MenuItem(
                request.getName().trim(),
                request.getDescription().trim(),
                request.getPrice(),
                request.getCategory().trim(),
                request.getImageUrl() != null ? request.getImageUrl().trim() : "",
                request.getAvailable() != null ? request.getAvailable() : true
        );
        return menuItemRepository.save(item);
    }

    @Transactional
    public MenuItem updateMenuItem(Long id, MenuItemRequest request) {
        MenuItem item = getMenuItemById(id);
        item.setName(request.getName().trim());
        item.setDescription(request.getDescription().trim());
        item.setPrice(request.getPrice());
        item.setCategory(request.getCategory().trim());
        item.setImageUrl(request.getImageUrl() != null ? request.getImageUrl().trim() : "");
        if (request.getAvailable() != null) {
            item.setAvailable(request.getAvailable());
        }
        return menuItemRepository.save(item);
    }

    @Transactional
    public MenuItem updateMenuItemPrice(Long id, BigDecimal price) {
        if (price == null || price.compareTo(BigDecimal.ONE) < 0) {
            throw new IllegalArgumentException("Price must be at least ₹1.00");
        }
        MenuItem item = getMenuItemById(id);
        item.setPrice(price);
        return menuItemRepository.save(item);
    }

    @Transactional
    public MenuItem updateAvailability(Long id, Boolean available) {
        MenuItem item = getMenuItemById(id);
        item.setAvailable(available != null ? available : !Boolean.TRUE.equals(item.getAvailable()));
        return menuItemRepository.save(item);
    }

    @Transactional
    public void deleteMenuItem(Long id) {
        if (!menuItemRepository.existsById(id)) {
            throw new ResourceNotFoundException("Menu item with ID " + id + " not found");
        }
        menuItemRepository.deleteById(id);
    }
}
