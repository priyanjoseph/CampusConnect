package com.nuvox.erp.modules.library;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface LibraryBookRepository extends JpaRepository<LibraryBook, String> {
    List<LibraryBook> findByCampusId(String campusId);
}

