package com.nuvox.erp.modules.teachers;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StaffMemberRepository extends JpaRepository<StaffMember, String> {
    List<StaffMember> findByCampusId(String campusId);
    Optional<StaffMember> findByUserId(String userId);
    Optional<StaffMember> findByEmployeeId(String employeeId);
}

