package com.nuvox.erp.modules.inventory;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "inventory_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InventoryItem {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "item_name", length = 150, nullable = false)
    private String itemName;

    @Column(name = "item_code", length = 50, unique = true, nullable = false)
    private String itemCode;

    @Column(length = 100, nullable = false)
    @Builder.Default
    private String category = "EQUIPMENT";

    @Column(nullable = false)
    @Builder.Default
    private Integer quantity = 1;

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String unit = "PIECES";

    @Column(name = "unit_cost", nullable = false)
    @Builder.Default
    private BigDecimal unitCost = BigDecimal.ZERO;

    @Column(length = 100)
    private String location;

    @Column(length = 30, nullable = false)
    @Builder.Default
    private String status = "IN_STOCK";

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

