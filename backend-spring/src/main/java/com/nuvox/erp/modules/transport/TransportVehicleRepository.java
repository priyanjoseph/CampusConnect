package com.nuvox.erp.modules.transport;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransportVehicleRepository extends JpaRepository<TransportVehicle, String> {
    List<TransportVehicle> findByCampusId(String campusId);
}

