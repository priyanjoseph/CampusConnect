package com.nuvox.erp.modules.transport;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "transport_routes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransportRoute {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "route_name", length = 100, nullable = false)
    private String routeName;

    @Column(name = "route_code", length = 30, nullable = false)
    private String routeCode;

    @Column(name = "start_location", length = 150, nullable = false)
    private String startLocation;

    @Column(name = "end_location", length = 150, nullable = false)
    private String endLocation;

    @Column(nullable = false)
    @Builder.Default
    private BigDecimal fare = BigDecimal.valueOf(120.00);

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "ACTIVE";

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

