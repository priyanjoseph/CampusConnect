package com.nuvox.erp.modules.transport;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "transport_vehicles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransportVehicle {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "campus_id", length = 36, nullable = false)
    private String campusId;

    @Column(name = "registration_number", length = 50, unique = true, nullable = false)
    private String registrationNumber;

    @Column(name = "vehicle_model", length = 100, nullable = false)
    private String vehicleModel;

    @Column(nullable = false)
    @Builder.Default
    private Integer capacity = 35;

    @Column(name = "driver_name", length = 100, nullable = false)
    private String driverName;

    @Column(name = "driver_phone", length = 30, nullable = false)
    private String driverPhone;

    @Column(name = "gps_tracking_id", length = 100)
    private String gpsTrackingId;

    @Column(length = 20, nullable = false)
    @Builder.Default
    private String status = "OPERATIONAL";

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}

