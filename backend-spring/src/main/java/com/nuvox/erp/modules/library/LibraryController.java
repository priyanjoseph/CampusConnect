package com.nuvox.erp.modules.library;

import com.nuvox.erp.common.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/library")
@RequiredArgsConstructor
@Tag(name = "Library Operations", description = "Book cataloging, issues, returns and inventory")
public class LibraryController {

    private final LibraryService libraryService;

    @GetMapping("/books")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'TEACHER', 'STUDENT')")
    @Operation(summary = "List library books")
    public ResponseEntity<ApiResponse<List<LibraryBook>>> listBooks(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(libraryService.getBooks(campusId)));
    }

    @PostMapping("/books")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Catalog a new book in the library")
    public ResponseEntity<ApiResponse<LibraryBook>> catalogBook(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @RequestBody LibraryBook book) {
        LibraryBook saved = libraryService.catalogBook(campusId, book);
        return new ResponseEntity<>(ApiResponse.success("Book cataloged", saved), HttpStatus.CREATED);
    }
}

