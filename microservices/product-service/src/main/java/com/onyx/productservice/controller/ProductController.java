package com.onyx.productservice.controller;

import com.onyx.productservice.model.Product;
import com.onyx.productservice.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductRepository productRepository;

    @GetMapping
    public List<Product> getAllProducts(
            @RequestParam(value = "category", required = false) String category,
            @RequestParam(value = "search", required = false) String search) {
        
        if (search != null && !search.trim().isEmpty()) {
            return productRepository.searchCatalog(search.trim());
        }
        
        if (category != null && !category.trim().isEmpty() && !category.equalsIgnoreCase("All")) {
            return productRepository.findByCategory(category);
        }

        return productRepository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Product> getProductById(@PathVariable Long id) {
        return productRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/categories")
    public List<String> getCategories() {
        return productRepository.findDistinctCategories();
    }

    @PutMapping("/{id}/stock")
    public ResponseEntity<Product> updateStock(@PathVariable Long id, @RequestParam("qty") Integer qty) {
        Product product = productRepository.findById(id).orElse(null);
        if (product == null) {
            return ResponseEntity.notFound().build();
        }
        
        if (product.getStock() < qty) {
            return ResponseEntity.badRequest().build(); // Insufficient inventory
        }

        product.setStock(product.getStock() - qty);
        Product saved = productRepository.save(product);
        return ResponseEntity.ok(saved);
    }
}
