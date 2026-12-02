package com.nuvox.erp;

import com.nuvox.erp.modules.campus.Campus;
import com.nuvox.erp.modules.campus.CampusDTO;
import com.nuvox.erp.modules.campus.CampusRepository;
import com.nuvox.erp.modules.campus.CampusService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CampusServiceTest {

    @Mock
    private CampusRepository campusRepository;

    @InjectMocks
    private CampusService campusService;

    private Campus sampleCampus;

    @BeforeEach
    void setUp() {
        sampleCampus = Campus.builder()
                .id("camp-001")
                .organizationId("org-nuvox-corp")
                .name("Downtown Campus")
                .code("DWT")
                .city("Metropolis")
                .state("NY")
                .address("100 Education Way")
                .phone("+1 555-0101")
                .email("downtown@nuvox.edu")
                .timezone("America/New_York")
                .currency("USD")
                .status("ACTIVE")
                .build();
    }

    @Test
    void testGetAllCampuses() {
        when(campusRepository.findAll()).thenReturn(List.of(sampleCampus));

        List<CampusDTO.Response> result = campusService.getAllCampuses();

        assertNotNull(result);
        assertEquals(1, result.size());
        assertEquals("Downtown Campus", result.get(0).getName());
        assertEquals("DWT", result.get(0).getCode());
        verify(campusRepository, times(1)).findAll();
    }

    @Test
    void testGetCampusByIdSuccess() {
        when(campusRepository.findById("camp-001")).thenReturn(Optional.of(sampleCampus));

        CampusDTO.Response response = campusService.getCampusById("camp-001");

        assertNotNull(response);
        assertEquals("camp-001", response.getId());
        assertEquals("Downtown Campus", response.getName());
    }

    @Test
    void testGetCampusByIdNotFound() {
        when(campusRepository.findById("invalid")).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> campusService.getCampusById("invalid"));
    }

    @Test
    void testCreateCampusSuccess() {
        CampusDTO.CreateRequest request = CampusDTO.CreateRequest.builder()
                .name("North Campus")
                .code("NTH")
                .city("Suburban")
                .address("200 North Blvd")
                .phone("+1 555-0102")
                .email("north@nuvox.edu")
                .build();

        when(campusRepository.findByCode("NTH")).thenReturn(Optional.empty());
        when(campusRepository.save(any(Campus.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CampusDTO.Response response = campusService.createCampus("org-nuvox-corp", request);

        assertNotNull(response);
        assertEquals("North Campus", response.getName());
        assertEquals("NTH", response.getCode());
        verify(campusRepository, times(1)).save(any(Campus.class));
    }

    @Test
    void testCreateCampusDuplicateCodeThrowsException() {
        CampusDTO.CreateRequest request = CampusDTO.CreateRequest.builder()
                .name("Downtown Copy")
                .code("DWT")
                .city("Metropolis")
                .address("100 Education Way")
                .phone("+1 555-0101")
                .email("downtown2@nuvox.edu")
                .build();

        when(campusRepository.findByCode("DWT")).thenReturn(Optional.of(sampleCampus));

        assertThrows(IllegalArgumentException.class, () -> campusService.createCampus("org-nuvox-corp", request));
        verify(campusRepository, never()).save(any(Campus.class));
    }
}

