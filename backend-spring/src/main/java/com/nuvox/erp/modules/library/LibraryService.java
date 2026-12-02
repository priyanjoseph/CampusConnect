package com.nuvox.erp.modules.library;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LibraryService {

    private final LibraryBookRepository bookRepository;

    @Transactional
    public LibraryBook catalogBook(String campusId, LibraryBook bookReq) {
        LibraryBook book = LibraryBook.builder()
                .id(UUID.randomUUID().toString())
                .campusId(campusId)
                .isbn(bookReq.getIsbn())
                .title(bookReq.getTitle())
                .author(bookReq.getAuthor())
                .publisher(bookReq.getPublisher())
                .category(bookReq.getCategory() != null ? bookReq.getCategory() : "GENERAL")
                .totalCopies(bookReq.getTotalCopies() != null ? bookReq.getTotalCopies() : 1)
                .availableCopies(bookReq.getTotalCopies() != null ? bookReq.getTotalCopies() : 1)
                .shelfLocation(bookReq.getShelfLocation())
                .status("AVAILABLE")
                .build();
        return bookRepository.save(book);
    }

    public List<LibraryBook> getBooks(String campusId) {
        return bookRepository.findByCampusId(campusId);
    }
}
