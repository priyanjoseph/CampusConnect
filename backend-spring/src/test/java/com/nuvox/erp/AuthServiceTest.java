package com.nuvox.erp;

import com.nuvox.erp.modules.auth.AuthDTO;
import com.nuvox.erp.modules.auth.AuthService;
import com.nuvox.erp.modules.auth.JwtTokenProvider;
import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserDTO;
import com.nuvox.erp.modules.users.UserRepository;
import com.nuvox.erp.modules.users.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserService userService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtTokenProvider jwtTokenProvider;

    @InjectMocks
    private AuthService authService;

    private User sampleUser;

    @BeforeEach
    void setUp() {
        Role adminRole = Role.builder().id("r1").name("SUPER_ADMIN").displayName("Super Admin").build();
        sampleUser = User.builder()
                .id("usr-001")
                .organizationId("org-nuvox-corp")
                .email("superadmin@nuvox.edu")
                .passwordHash("hashed-password-123")
                .fullName("Super Admin")
                .roles(Set.of(adminRole))
                .build();
    }

    @Test
    void testLoginSuccess() {
        AuthDTO.LoginRequest req = AuthDTO.LoginRequest.builder()
                .email("superadmin@nuvox.edu")
                .password("Admin123!")
                .build();

        when(userRepository.findByEmail("superadmin@nuvox.edu")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("Admin123!", "hashed-password-123")).thenReturn(true);
        when(userService.mapToResponse(sampleUser)).thenReturn(
                UserDTO.Response.builder()
                        .id("usr-001")
                        .email("superadmin@nuvox.edu")
                        .fullName("Super Admin")
                        .roles(List.of("SUPER_ADMIN"))
                        .build()
        );
        when(jwtTokenProvider.generateToken(anyString(), anyString(), any(), any(), any())).thenReturn("mocked.jwt.token");

        AuthDTO.TokenResponse resp = authService.login(req);

        assertNotNull(resp);
        assertEquals("mocked.jwt.token", resp.getAccessToken());
        assertEquals("Bearer", resp.getTokenType());
        assertEquals("superadmin@nuvox.edu", resp.getUser().getEmail());
        verify(userRepository, times(1)).save(sampleUser);
    }

    @Test
    void testLoginInvalidPassword() {
        AuthDTO.LoginRequest req = AuthDTO.LoginRequest.builder()
                .email("superadmin@nuvox.edu")
                .password("WrongPassword")
                .build();

        when(userRepository.findByEmail("superadmin@nuvox.edu")).thenReturn(Optional.of(sampleUser));
        when(passwordEncoder.matches("WrongPassword", "hashed-password-123")).thenReturn(false);

        assertThrows(IllegalArgumentException.class, () -> authService.login(req));
        verify(userRepository, never()).save(sampleUser);
    }
}

