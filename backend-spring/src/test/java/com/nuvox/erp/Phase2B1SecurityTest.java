package com.nuvox.erp;

import com.nuvox.erp.modules.auth.JwtTokenProvider;
import com.nuvox.erp.modules.users.*;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.Set;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@TestPropertySource(properties = {
        "jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
        "cors.allowed-origins=https://campusconnect-delta-tan.vercel.app"
})
class Phase2B1SecurityTest {

    private static final String TEST_SECRET_B64 = "MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PermissionRepository permissionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private SecretKey signingKey;

    @BeforeEach
    void setUp() {
        signingKey = Keys.hmacShaKeyFor(Base64.getDecoder().decode(TEST_SECRET_B64));
    }

    private Role ensureRole(String id, String name, Set<Permission> perms) {
        return roleRepository.findByName(name).orElseGet(() ->
                roleRepository.save(Role.builder()
                        .id(id)
                        .name(name)
                        .displayName(name)
                        .isSystem(true)
                        .permissions(perms)
                        .build()));
    }

    private Permission ensurePermission(String id, String code) {
        return permissionRepository.findAll().stream()
                .filter(p -> code.equals(p.getCode()))
                .findFirst()
                .orElseGet(() -> permissionRepository.save(Permission.builder()
                        .id(id)
                        .code(code)
                        .displayName(code)
                        .category("TEST")
                        .build()));
    }

    private User ensureUser(String id, String email, boolean isActive, String status, Set<Role> roles) {
        return userRepository.findById(id).map(existing -> {
            existing.setIsActive(isActive);
            existing.setStatus(status);
            existing.setRoles(roles);
            return userRepository.save(existing);
        }).orElseGet(() -> userRepository.save(User.builder()
                .id(id)
                .organizationId("org-campusconnect-01")
                .email(email)
                .passwordHash(passwordEncoder.encode("TestPass123!"))
                .fullName("Test " + id)
                .status(status)
                .isActive(isActive)
                .mustChangePassword(false)
                .roles(roles)
                .build()));
    }

    private String signFastApiAccessToken(String userId, String email) {
        return Jwts.builder()
                .subject(userId)
                .claim("email", email)
                .claim("jti", "jti-" + userId)
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    @Test
    void testProtectedEndpointsRequireAuthentication() throws Exception {
        mockMvc.perform(get("/auth/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/students")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/finance/structures")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/audit-logs")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/actuator/info")).andExpect(status().isUnauthorized());
    }

    @Test
    void testLoginAndActuatorHealthRemainPublic() throws Exception {
        mockMvc.perform(get("/actuator/health"))
                .andExpect(status().isOk());

        mockMvc.perform(options("/students")
                        .header("Origin", "https://campusconnect-delta-tan.vercel.app")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isOk());

        Permission pGrades = ensurePermission("perm-sec-grades", "marks:write");
        Role teacherRole = ensureRole("role-sec-teacher", "TEACHER", Set.of(pGrades));
        ensureUser("usr-sec-login", "sec.login@campusconnect.edu", true, "ACTIVE", Set.of(teacherRole));

        mockMvc.perform(post("/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"sec.login@campusconnect.edu\",\"password\":\"TestPass123!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
    }

    @Test
    void testFastApiTokenWithoutRoleClaimsResolvesDatabaseAuthorities() throws Exception {
        Permission pMarks = ensurePermission("perm-sec-grades-2", "marks:write");
        Role teacherRole = ensureRole("role-sec-teacher-2", "TEACHER", Set.of(pMarks));
        Role principalRole = ensureRole("role-sec-principal", "PRINCIPAL", Set.of());
        ensureUser("usr-sec-fastapi", "sec.fastapi@campusconnect.edu", true, "ACTIVE", Set.of(teacherRole, principalRole));

        String fastApiToken = signFastApiAccessToken("usr-sec-fastapi", "sec.fastapi@campusconnect.edu");

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer " + fastApiToken)
                        .header("X-Role", "SUPER_ADMIN")
                        .header("X-User-Id", "usr-forged"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.userId").value("usr-sec-fastapi"))
                .andExpect(jsonPath("$.data.authorities", hasItem("ROLE_TEACHER")))
                .andExpect(jsonPath("$.data.authorities", hasItem("marks:write")))
                .andExpect(jsonPath("$.data.authorities", not(hasItem("ROLE_PRINCIPAL"))))
                .andExpect(jsonPath("$.data.authorities", not(hasItem("ROLE_SUPER_ADMIN"))));
    }

    @Test
    void testSpringTokenUsesAuthoritativeDatabaseRolesIgnoringForgedClaims() throws Exception {
        Permission pChild = ensurePermission("perm-sec-child", "child:learning_view");
        Role studentRole = ensureRole("role-sec-student", "STUDENT", Set.of(pChild));
        ensureUser("usr-sec-student", "sec.student@campusconnect.edu", true, "ACTIVE", Set.of(studentRole));

        // Forge SUPER_ADMIN inside token claims while DB user only has STUDENT
        String springTokenWithForgedClaim = jwtTokenProvider.generateToken(
                "usr-sec-student",
                "sec.student@campusconnect.edu",
                List.of("SUPER_ADMIN"),
                List.of("org:manage"),
                "c-downtown-01"
        );

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer " + springTokenWithForgedClaim))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.userId").value("usr-sec-student"))
                .andExpect(jsonPath("$.data.authorities", hasItem("ROLE_STUDENT")))
                .andExpect(jsonPath("$.data.authorities", not(hasItem("ROLE_SUPER_ADMIN"))))
                .andExpect(jsonPath("$.data.authorities", not(hasItem("org:manage"))));
    }

    @Test
    void testMissingInactiveSuspendedAndDecommissionedUsersRejected() throws Exception {
        // 1. Missing user
        String missingUserToken = signFastApiAccessToken("usr-does-not-exist", "missing@campusconnect.edu");
        mockMvc.perform(get("/auth/me").header("Authorization", "Bearer " + missingUserToken))
                .andExpect(status().isUnauthorized());

        // 2. Inactive user (is_active = false)
        Role teacherRole = ensureRole("role-sec-teacher-3", "TEACHER", Set.of());
        ensureUser("usr-sec-inactive", "sec.inactive@campusconnect.edu", false, "ACTIVE", Set.of(teacherRole));
        String inactiveToken = signFastApiAccessToken("usr-sec-inactive", "sec.inactive@campusconnect.edu");
        mockMvc.perform(get("/auth/me").header("Authorization", "Bearer " + inactiveToken))
                .andExpect(status().isUnauthorized());

        // 3. Non-ACTIVE status user
        ensureUser("usr-sec-suspended", "sec.suspended@campusconnect.edu", true, "SUSPENDED", Set.of(teacherRole));
        String suspendedToken = signFastApiAccessToken("usr-sec-suspended", "sec.suspended@campusconnect.edu");
        mockMvc.perform(get("/auth/me").header("Authorization", "Bearer " + suspendedToken))
                .andExpect(status().isUnauthorized());

        // 4. Decommissioned-only role user (PRINCIPAL / HR / PARENT)
        Role parentRole = ensureRole("role-sec-parent", "PARENT", Set.of());
        ensureUser("usr-sec-parent", "sec.parent@campusconnect.edu", true, "ACTIVE", Set.of(parentRole));
        String decommissionedToken = signFastApiAccessToken("usr-sec-parent", "sec.parent@campusconnect.edu");
        mockMvc.perform(get("/auth/me").header("Authorization", "Bearer " + decommissionedToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testRefreshTokenCannotAuthenticateApiRequests() throws Exception {
        Role teacherRole = ensureRole("role-sec-teacher-4", "TEACHER", Set.of());
        ensureUser("usr-sec-refresh", "sec.refresh@campusconnect.edu", true, "ACTIVE", Set.of(teacherRole));

        String refreshToken = Jwts.builder()
                .subject("usr-sec-refresh")
                .claim("type", "refresh")
                .claim("jti", "jti-refresh-api-block")
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();

        mockMvc.perform(get("/auth/me")
                        .header("Authorization", "Bearer " + refreshToken))
                .andExpect(status().isUnauthorized());
    }
}
