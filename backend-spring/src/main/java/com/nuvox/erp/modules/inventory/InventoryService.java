package com.nuvox.erp.modules.inventory;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InventoryService {

    private final InventoryItemRepository inventoryRepository;

    @Transactional
    public InventoryItem addItem(String campusId, InventoryItem item) {
        item.setId(UUID.randomUUID().toString());
        item.setCampusId(campusId);
        item.setStatus("IN_STOCK");
        return inventoryRepository.save(item);
    }

    public List<InventoryItem> getItems(String campusId) {
        return inventoryRepository.findByCampusId(campusId);
    }
}
