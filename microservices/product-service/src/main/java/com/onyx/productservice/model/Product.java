package com.onyx.productservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "products")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 512)
    private String title;

    private String category;

    private Double price;

    private Double originalPrice;

    private Integer discount;

    private Double rating;

    private Integer reviewsCount;

    @Column(length = 2048)
    private String image;

    private Integer stock;

    private String brand;

    @Column(length = 4096)
    private String description;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "product_specifications", joinColumns = @JoinColumn(name = "product_id"))
    @MapKeyColumn(name = "spec_key")
    @Column(name = "spec_value", length = 1024)
    @Builder.Default
    private Map<String, String> specifications = new HashMap<>();
}
