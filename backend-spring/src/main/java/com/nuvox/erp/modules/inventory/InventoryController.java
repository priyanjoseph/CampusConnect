package com.nuvox.erp.modules.inventory;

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
@RequestMapping("/inventory")
@RequiredArgsConstructor
@Tag(name = "Inventory & Assets", description = "Procurement, laboratory supplies, stock register & asset tracking")
public class InventoryController {

    private final InventoryService inventoryService;

    @GetMapping("/items")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN', 'ACCOUNTANT')")
    @Operation(summary = "List campus inventory and asset records")
    public ResponseEntity<ApiResponse<List<InventoryItem>>> listItems(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId) {
        return ResponseEntity.ok(ApiResponse.success(inventoryService.getItems(campusId)));
    }

    @PostMapping("/items")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN', 'ADMIN', 'SCHOOL_ADMIN')")
    @Operation(summary = "Record new inventory or asset item")
    public ResponseEntity<ApiResponse<InventoryItem>> addItem(
            @RequestHeader(value = "X-Campus-Id", defaultValue = "camp-downtown") String campusId,
            @RequestBody InventoryItem item) {
        InventoryItem saved = inventoryService.addItem(campusId, item);
        return new ResponseEntity<>(ApiResponse.success("Item recorded", saved), HttpStatus.CREATED);
    }
}

