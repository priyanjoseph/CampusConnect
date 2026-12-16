package com.nuvox.erp;

import com.nuvox.erp.modules.teachers.StaffDTO;
import com.nuvox.erp.modules.teachers.StaffMember;
import com.nuvox.erp.modules.teachers.StaffMemberRepository;
import com.nuvox.erp.modules.teachers.StaffService;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StaffServiceTest {

    @Mock
    private StaffMemberRepository staffRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private StaffService staffService;

    @Test
    void testNewStaffUserUsesRandomTemporaryPasswordAndForcesPasswordChange() {
        StaffDTO.CreateRequest req1 = StaffDTO.CreateRequest.builder()
                .email("new.staff1@campusconnect.edu")
                .fullName("New Staff One")
                .designation("Mathematics Teacher")
                .build();
        StaffDTO.CreateRequest req2 = StaffDTO.CreateRequest.builder()
                .email("new.staff2@campusconnect.edu")
                .fullName("New Staff Two")
                .designation("Science Teacher")
                .build();

        when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());
        when(passwordEncoder.encode(anyString())).thenAnswer(i -> "encoded::" + i.getArgument(0));
        when(userRepository.save(any(User.class))).thenAnswer(i -> i.getArgument(0));
        when(staffRepository.count()).thenReturn(0L, 1L);
        when(staffRepository.save(any(StaffMember.class))).thenAnswer(i -> i.getArgument(0));

        StaffDTO.Response resp1 = staffService.createStaffMember("camp-downtown", req1);
        StaffDTO.Response resp2 = staffService.createStaffMember("camp-downtown", req2);

        ArgumentCaptor<String> rawPasswords = ArgumentCaptor.forClass(String.class);
        verify(passwordEncoder, times(2)).encode(rawPasswords.capture());
        List<String> generated = rawPasswords.getAllValues();

        assertEquals(2, generated.size());
        assertNotEquals("Staff123!", generated.get(0));
        assertNotEquals("Staff123!", generated.get(1));
        assertNotEquals(generated.get(0), generated.get(1));
        assertTrue(generated.get(0).length() >= 20);
        assertTrue(generated.get(1).length() >= 20);

        ArgumentCaptor<User> savedUsers = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(2)).save(savedUsers.capture());
        for (User saved : savedUsers.getAllValues()) {
            assertTrue(Boolean.TRUE.equals(saved.getMustChangePassword()));
            assertTrue(Boolean.TRUE.equals(saved.getIsActive()));
            assertTrue(saved.getPasswordHash().startsWith("encoded::"));
        }

        assertNotNull(resp1.getUserId());
        assertNotNull(resp2.getUserId());
    }
}
