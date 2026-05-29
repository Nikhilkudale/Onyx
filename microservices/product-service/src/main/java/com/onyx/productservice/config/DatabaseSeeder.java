package com.onyx.productservice.config;

import com.onyx.productservice.model.Product;
import com.onyx.productservice.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

    private final ProductRepository productRepository;

    @Override
    public void run(String... args) throws Exception {
        if (productRepository.count() > 0) {
            return; // Already seeded!
        }

        Map<String, String> specs1 = new HashMap<>();
        specs1.put("Model Name", "iPhone 15 Pro");
        specs1.put("Display Size", "15.49 cm (6.1 inch)");
        specs1.put("Processor", "A17 Pro Chip");
        specs1.put("Resolution", "2556 x 1179 Pixels Super Retina XDR");
        specs1.put("Camera", "48MP + 12MP + 12MP Rear | 12MP Front");
        specs1.put("OS", "iOS 17");

        Product product1 = Product.builder()
                .title("Apple iPhone 15 Pro (Natural Titanium, 128 GB)")
                .category("Mobiles")
                .price(119900.0)
                .originalPrice(134900.0)
                .discount(11)
                .rating(4.7)
                .reviewsCount(3840)
                .image("https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=500&auto=format&fit=crop&q=60")
                .stock(12)
                .brand("Apple")
                .description("iPhone 15 Pro features a strong and light aerospace-grade titanium design with a textured matte-glass back. It also features a Ceramic Shield front that's tougher than any smartphone glass. And it's splash, water, and dust resistant.")
                .specifications(specs1)
                .build();

        Map<String, String> specs2 = new HashMap<>();
        specs2.put("Model Name", "Galaxy S24 Ultra 5G");
        specs2.put("Display Size", "17.27 cm (6.8 inch)");
        specs2.put("Resolution", "3120 x 1440 Pixels Quad HD+");
        specs2.put("Processor", "Snapdragon 8 Gen 3 for Galaxy");
        specs2.put("Camera", "200MP + 50MP + 12MP + 10MP | 12MP Front");
        specs2.put("OS", "Android 14");

        Product product2 = Product.builder()
                .title("SAMSUNG Galaxy S24 Ultra 5G (Titanium Gray, 256 GB)")
                .category("Mobiles")
                .price(129999.0)
                .originalPrice(139999.0)
                .discount(7)
                .rating(4.8)
                .reviewsCount(1950)
                .image("https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500&auto=format&fit=crop&q=60")
                .stock(8)
                .brand("Samsung")
                .description("Galaxy S24 Ultra, the ultimate form of Galaxy Ultra with a new titanium exterior and a 17.27 cm (6.8\") flat display. It is an absolute marvel of design. Meet Galaxy S24 Ultra, powered by Galaxy AI.")
                .specifications(specs2)
                .build();

        Map<String, String> specs3 = new HashMap<>();
        specs3.put("Outer Material", "Mesh");
        specs3.put("Closure", "Lace-Ups");
        specs3.put("Occasion", "Sports/Running");
        specs3.put("Sole Material", "Rubber");
        specs3.put("Weight", "280g (single shoe)");

        Product product3 = Product.builder()
                .title("PUMA Aviator Premium Unisex Running Shoes")
                .category("Fashion")
                .price(3499.0)
                .originalPrice(6999.0)
                .discount(50)
                .rating(4.2)
                .reviewsCount(12850)
                .image("https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=60")
                .stock(45)
                .brand("PUMA")
                .description("A functional, lightweight shoe engineered for high performance, featuring a breathable mesh upper, supportive overlays, and an ultra-comfortable cushioned midsole for effortless daily runs.")
                .specifications(specs3)
                .build();

        Map<String, String> specs4 = new HashMap<>();
        specs4.put("Type", "Over the Ear");
        specs4.put("Battery Life", "Up to 30 Hours");
        specs4.put("Charge Time", "3.5 Hours");
        specs4.put("Bluetooth Version", "5.2");
        specs4.put("Warranty", "1 Year");

        Product product4 = Product.builder()
                .title("Sony WH-1000XM5 Wireless Active Noise Cancelling Headphones")
                .category("Electronics")
                .price(26990.0)
                .originalPrice(34990.0)
                .discount(22)
                .rating(4.6)
                .reviewsCount(5430)
                .image("https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=60")
                .stock(14)
                .brand("Sony")
                .description("Industry leading noise cancellation with two processors controlling 8 microphones, Auto NC Optimizer designed to auto-optimize cancelation based on wearing conditions, and an ultra-comfortable synthetic leather headband.")
                .specifications(specs4)
                .build();

        productRepository.saveAll(List.of(product1, product2, product3, product4));
        System.out.println(">>> Seeded luxury product inventory successfully built into JDBC datasource.");
    }
}
