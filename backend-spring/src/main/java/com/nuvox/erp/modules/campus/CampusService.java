package com.nuvox.erp.modules.campus;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CampusService {

    private final CampusRepository campusRepository;

    public List<CampusDTO.Response> getAllCampuses() {
        return campusRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    public CampusDTO.Response getCampusById(String id) {
        Campus campus = campusRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Campus not found with id: " + id));
        return mapToResponse(campus);
    }

    @Transactional
    public CampusDTO.Response createCampus(String organizationId, CampusDTO.CreateRequest request) {
        campusRepository.findByCode(request.getCode()).ifPresent(c -> {
            throw new IllegalArgumentException("Campus with code " + request.getCode() + " already exists");
        });

        Campus campus = Campus.builder()
                .id(UUID.randomUUID().toString())
                .organizationId(organizationId != null ? organizationId : "org-nuvox-corp")
                .name(request.getName())
                .code(request.getCode().toUpperCase())
                .city(request.getCity())
                .state(request.getState() != null ? request.getState() : "State")
                .country(request.getCountry() != null ? request.getCountry() : "USA")
                .address(request.getAddress())
                .phone(request.getPhone())
                .email(request.getEmail())
                .timezone(request.getTimezone() != null ? request.getTimezone() : "America/New_York")
                .currency(request.getCurrency() != null ? request.getCurrency() : "USD")
                .status("ACTIVE")
                .build();

        campus = campusRepository.save(campus);
        return mapToResponse(campus);
    }

    private CampusDTO.Response mapToResponse(Campus campus) {
        return CampusDTO.Response.builder()
                .id(campus.getId())
                .organizationId(campus.getOrganizationId())
                .name(campus.getName())
                .code(campus.getCode())
                .city(campus.getCity())
                .state(campus.getState())
                .country(campus.getCountry())
                .address(campus.getAddress())
                .phone(campus.getPhone())
                .email(campus.getEmail())
                .timezone(campus.getTimezone())
                .currency(campus.getCurrency())
                .status(campus.getStatus())
                .createdAt(campus.getCreatedAt())
                .build();
    }
}

