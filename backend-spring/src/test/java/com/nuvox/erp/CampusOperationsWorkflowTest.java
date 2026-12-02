package com.nuvox.erp;

import com.nuvox.erp.modules.inventory.InventoryItem;
import com.nuvox.erp.modules.inventory.InventoryItemRepository;
import com.nuvox.erp.modules.inventory.InventoryService;
import com.nuvox.erp.modules.library.LibraryBook;
import com.nuvox.erp.modules.library.LibraryBookRepository;
import com.nuvox.erp.modules.library.LibraryService;
import com.nuvox.erp.modules.transport.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CampusOperationsWorkflowTest {

    @Mock
    private LibraryBookRepository libraryBookRepository;
    @InjectMocks
    private LibraryService libraryService;

    @Mock
    private TransportRouteRepository routeRepository;
    @Mock
    private TransportVehicleRepository vehicleRepository;
    @InjectMocks
    private TransportService transportService;

    @Mock
    private InventoryItemRepository inventoryRepository;
    @InjectMocks
    private InventoryService inventoryService;

    private String campusId = "camp-downtown";

    @Test
    void testWorkflow13_LibraryTransportAndInventoryOperations() {
        // 1. Library Book Cataloging
        LibraryBook book = LibraryBook.builder()
                .isbn("978-0134685991")
                .title("Effective Java 3rd Edition")
                .author("Joshua Bloch")
                .totalCopies(5)
                .shelfLocation("CS-102")
                .build();

        when(libraryBookRepository.save(any(LibraryBook.class))).thenAnswer(i -> i.getArgument(0));

        LibraryBook cataloged = libraryService.catalogBook(campusId, book);
        assertNotNull(cataloged.getId());
        assertEquals("Effective Java 3rd Edition", cataloged.getTitle());
        assertEquals("AVAILABLE", cataloged.getStatus());

        // 2. Transport Route & Bus Registration
        TransportRoute route = TransportRoute.builder()
                .routeName("Route 4 - North Suburbs")
                .routeCode("R-04")
                .startLocation("City Terminal")
                .endLocation("Campus Main Gate")
                .fare(BigDecimal.valueOf(150.0))
                .build();

        when(routeRepository.save(any(TransportRoute.class))).thenAnswer(i -> i.getArgument(0));

        TransportRoute savedRoute = transportService.createRoute(campusId, route);
        assertNotNull(savedRoute.getId());
        assertEquals("Route 4 - North Suburbs", savedRoute.getRouteName());

        TransportVehicle bus = TransportVehicle.builder()
                .registrationNumber("BUS-NY-8899")
                .vehicleModel("BlueBird 40-Seater")
                .capacity(40)
                .driverName("Michael Scott")
                .driverPhone("+1 555-0144")
                .build();

        when(vehicleRepository.save(any(TransportVehicle.class))).thenAnswer(i -> i.getArgument(0));

        TransportVehicle savedBus = transportService.registerVehicle(campusId, bus);
        assertNotNull(savedBus.getId());
        assertEquals("BUS-NY-8899", savedBus.getRegistrationNumber());

        // 3. Inventory Stock Recording
        InventoryItem item = InventoryItem.builder()
                .itemName("Advanced Optical Microscope")
                .itemCode("LAB-MIC-01")
                .category("EQUIPMENT")
                .quantity(15)
                .unit("UNITS")
                .unitCost(BigDecimal.valueOf(450.00))
                .location("Physics & Biology Lab")
                .build();

        when(inventoryRepository.save(any(InventoryItem.class))).thenAnswer(i -> i.getArgument(0));

        InventoryItem savedItem = inventoryService.addItem(campusId, item);
        assertNotNull(savedItem.getId());
        assertEquals("Advanced Optical Microscope", savedItem.getItemName());
        assertEquals("IN_STOCK", savedItem.getStatus());
    }
}

