package com.nuvox.erp.modules.campus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CampusRepository extends JpaRepository<Campus, String> {
    Optional<Campus> findByCode(String code);
    List<Campus> findByOrganizationId(String organizationId);
}

