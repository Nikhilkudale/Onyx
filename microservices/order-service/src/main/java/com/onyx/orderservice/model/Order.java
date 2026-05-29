package com.onyx.orderservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "orders")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private String userEmail;

    @OneToOne(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "shipping_address_id")
    private ShippingAddress shippingAddress;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "order_id")
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    private Double originalSubtotal;
    private Double totalDiscount;
    private Double deliveryCharges;
    private Double taxAmount;
    private Double finalTotal;

    private String paymentMethod;
    private String orderStatus; // PLACED, SHIPPED, DELIVERED, CANCELLED
    private String springOrderLogId;

    private LocalDateTime createdAt;
    private LocalDateTime estimatedDelivery;
}
