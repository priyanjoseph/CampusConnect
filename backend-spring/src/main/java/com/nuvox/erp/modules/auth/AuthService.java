package com.nuvox.erp.modules.auth;

import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserDTO;
import com.nuvox.erp.modules.users.UserRepository;
import com.nuvox.erp.modules.users.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthDTO.TokenResponse login(AuthDTO.LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        if (!Boolean.TRUE.equals(user.getIsActive()) || !"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new IllegalArgumentException("User account is inactive or disabled");
        }

        if (RoleConstants.extractActiveRoles(user).isEmpty()) {
            throw new IllegalArgumentException("User role is decommissioned or not authorized to log in");
        }

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);

        UserDTO.Response userResponse = userService.mapToResponse(user);
        String accessToken = jwtTokenProvider.generateToken(
                user.getId(),
                user.getEmail(),
                userResponse.getRoles(),
                userResponse.getPermissions(),
                user.getDefaultCampusId()
        );
        String refreshToken = UUID.randomUUID().toString();

        return AuthDTO.TokenResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresIn(86400L)
                .user(userResponse)
                .build();
    }
}

