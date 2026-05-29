package com.onyx.orderservice.controller;

import com.onyx.orderservice.model.Order;
import com.onyx.orderservice.model.OrderItem;
import com.onyx.orderservice.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderRepository orderRepository;
    private final RestTemplate restTemplate;

    @PostMapping("/checkout")
    public ResponseEntity<Map<String, Object>> placeOrder(@RequestBody Order order, @RequestHeader(value = "Authorization", required = false) String token) {
        Map<String, Object> errorResponse = new HashMap<>();

        // 1. PINCODE VALIDATION (Pristine resilience check)
        String pincode = order.getShippingAddress().getPincode();
        if (pincode == null || pincode.trim().length() != 6 || !pincode.startsWith("4")) {
            errorResponse.put("success", false);
            errorResponse.put("error", "INVALID_PINCODE");
            errorResponse.put("message", "Service Blocked: The provided 6-digit Pincode falls outside the serviceable luxury corridors. Custom orders require a leading service index of '4'.");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
        }

        // 2. STOCK DECREMENT INTEGRATION (Microservices inter-process call)
        try {
            for (OrderItem item : order.getItems()) {
                // Inform product microservice via Eureka virtual hosts URI
                String updateStockUrl = "http://product-service/api/products/" + item.getProductId() + "/stock?qty=" + item.getQuantity();
                restTemplate.put(updateStockUrl, null);
            }
        } catch (Exception ex) {
            errorResponse.put("success", false);
            errorResponse.put("error", "INVENTORY_FAILURE");
            errorResponse.put("message", "Database Sync Interrupted: Some artifacts are currently unavailable or backing stocks are exhausted.");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(errorResponse);
        }

        // 3. SET METADATA
        order.setCreatedAt(LocalDateTime.now());
        order.setEstimatedDelivery(LocalDateTime.now().plusDays(4));
        order.setOrderStatus("PLACED");
        order.setSpringOrderLogId("TRANS-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());

        Order savedOrder = orderRepository.save(order);

        Map<String, Object> successResponse = new HashMap<>();
        successResponse.put("success", true);
        successResponse.put("order", savedOrder);
        successResponse.put("message", "Order placed successfully matching enterprise Spring specs.");

        return ResponseEntity.ok(successResponse);
    }

    @GetMapping("/user/{userId}")
    public List<Order> getUserOrders(@PathVariable Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<Order> updateStatus(@PathVariable Long id, @RequestParam("status") String status) {
        Order order = orderRepository.findById(id).orElse(null);
        if (order == null) {
            return ResponseEntity.notFound().build();
        }

        order.setOrderStatus(status.toUpperCase());
        Order updated = orderRepository.save(order);
        return ResponseEntity.ok(updated);
    }
}
