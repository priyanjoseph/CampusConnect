package com.nuvox.erp.modules.campus;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "campuses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Campus {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "organization_id", length = 36, nullable = false)
    private String organizationId;

    @Column(length = 150, nullable = false)
    private String name;

    @Column(length = 30, unique = true, nullable = false)
    private String code;

    @Column(length = 100, nullable = false)
    private String city;

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    @Builder.Default
    private String country = "USA";

    @Column(name = "postal_code", length = 20)
    private String postalCode;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String address;

    @Column(length = 30, nullable = false)
    private String phone;

    @Column(length = 120, nullable = false)
    private String email;

    @Column(length = 50, nullable = false)
    @Builder.Default
    private String timezone = "America/New_York";

    @Column(length = 10)
    @Builder.Default
    private String currency = "USD";

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}

