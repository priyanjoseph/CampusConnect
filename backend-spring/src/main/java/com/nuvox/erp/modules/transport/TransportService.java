package com.nuvox.erp.modules.transport;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TransportService {

    private final TransportRouteRepository routeRepository;
    private final TransportVehicleRepository vehicleRepository;

    @Transactional
    public TransportRoute createRoute(String campusId, TransportRoute route) {
        route.setId(UUID.randomUUID().toString());
        route.setCampusId(campusId);
        route.setStatus("ACTIVE");
        return routeRepository.save(route);
    }

    public List<TransportRoute> getRoutes(String campusId) {
        return routeRepository.findByCampusId(campusId);
    }

    @Transactional
    public TransportVehicle registerVehicle(String campusId, TransportVehicle vehicle) {
        vehicle.setId(UUID.randomUUID().toString());
        vehicle.setCampusId(campusId);
        vehicle.setStatus("OPERATIONAL");
        return vehicleRepository.save(vehicle);
    }

    public List<TransportVehicle> getVehicles(String campusId) {
        return vehicleRepository.findByCampusId(campusId);
    }
}
