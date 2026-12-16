package com.nuvox.erp.config;

import com.nuvox.erp.modules.campus.Campus;
import com.nuvox.erp.modules.campus.CampusRepository;
import com.nuvox.erp.modules.organization.Organization;
import com.nuvox.erp.modules.organization.OrganizationRepository;
import com.nuvox.erp.modules.users.Permission;
import com.nuvox.erp.modules.users.PermissionRepository;
import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.RoleRepository;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Component
@Profile("!prod")
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements ApplicationRunner {

    private final OrganizationRepository organizationRepository;
    private final CampusRepository campusRepository;
    private final RoleRepository roleRepository;
    private final PermissionRepository permissionRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (organizationRepository.count() > 0) {
            log.info("[DataSeeder] Data already seeded — skipping.");
            return;
        }

        log.info("[DataSeeder] Seeding development data...");

        // ── Organization ──────────────────────────────────────────────
        Organization org = Organization.builder()
                .id("org-campusconnect-01")
                .name("CampusConnect School")
                .code("CAMPUSCONNECT")
                .domain("campusconnect.edu")
                .contactEmail("admin@campusconnect.edu")
                .contactPhone("+1-555-0100")
                .status("ACTIVE")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        organizationRepository.save(org);

        // ── Campus ────────────────────────────────────────────────────
        Campus campus = Campus.builder()
                .id("camp-downtown-01")
                .organizationId(org.getId())
                .name("Downtown Campus")
                .code("DOWNTOWN")
                .address("123 Education Lane")
                .city("Springfield")
                .state("IL")
                .country("USA")
                .postalCode("62701")
                .phone("+1-555-0101")
                .email("downtown@campusconnect.edu")
                .timezone("America/Chicago")
                .currency("USD")
                .status("ACTIVE")
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        campusRepository.save(campus);

        // ── Permissions ────────────────────────────────────────────────
        List<Permission> permissions = seedPermissions();

        // ── Roles ─────────────────────────────────────────────────────
        Role superAdminRole  = seedRole("SUPER_ADMIN",  "Super Administrator",  "Full system access", true,  permissions);
        Role schoolAdminRole = seedRole("SCHOOL_ADMIN", "School Administrator", "School-level admin",  true,  permissions.subList(0, Math.min(20, permissions.size())));
        Role teacherRole     = seedRole("TEACHER",      "Teacher",             "Classroom management", true, permissions.subList(0, Math.min(10, permissions.size())));
        Role parentRole      = seedRole("PARENT",       "Parent / Guardian",   "Parent portal access", true, permissions.subList(0, Math.min(5, permissions.size())));
        Role studentRole     = seedRole("STUDENT",      "Student",             "Student portal access", true, permissions.subList(0, Math.min(4, permissions.size())));
        Role accountantRole  = seedRole("ACCOUNTANT",   "Accountant",          "Finance management",   true, permissions.subList(0, Math.min(8, permissions.size())));
        Role hrRole          = seedRole("HR",            "HR Manager",         "HR and payroll",        true, permissions.subList(0, Math.min(8, permissions.size())));

        // ── Seed Users ─────────────────────────────────────────────────
        seedUser("superadmin@campusconnect.edu", "Admin123!", "Super Admin",  org.getId(), campus.getId(), Set.of(superAdminRole));
        seedUser("principal@campusconnect.edu",  "Admin123!", "School Principal", org.getId(), campus.getId(), Set.of(schoolAdminRole));
        seedUser("teacher@campusconnect.edu",    "Admin123!", "Demo Teacher",    org.getId(), campus.getId(), Set.of(teacherRole));
        seedUser("parent@campusconnect.edu",     "Admin123!", "Demo Parent",     org.getId(), campus.getId(), Set.of(parentRole));
        seedUser("student@campusconnect.edu",    "Admin123!", "Demo Student",    org.getId(), campus.getId(), Set.of(studentRole));
        seedUser("accountant@campusconnect.edu", "Admin123!", "Demo Accountant", org.getId(), campus.getId(), Set.of(accountantRole));
        seedUser("hr@campusconnect.edu",         "Admin123!", "Demo HR Manager", org.getId(), campus.getId(), Set.of(hrRole));

        log.info("[DataSeeder] ✅ Seed complete — 1 org, 1 campus, {} permissions, 7 roles, 7 users", permissions.size());
        log.info("[DataSeeder] 🔑 Admin login: superadmin@campusconnect.edu / Admin123!");
    }

    private List<Permission> seedPermissions() {
        String[][] perms = {
            // Students
            {"students:read",   "View Students",         "STUDENTS"},
            {"students:write",  "Manage Students",       "STUDENTS"},
            {"students:delete", "Delete Students",       "STUDENTS"},
            // Academics
            {"academics:read",  "View Academics",        "ACADEMICS"},
            {"academics:write", "Manage Academics",      "ACADEMICS"},
            // Attendance
            {"attendance:read",  "View Attendance",      "ATTENDANCE"},
            {"attendance:write", "Mark Attendance",      "ATTENDANCE"},
            // Exams
            {"exams:read",   "View Examinations",        "EXAMINATIONS"},
            {"exams:write",  "Manage Examinations",      "EXAMINATIONS"},
            {"marks:write",  "Enter Marks",              "EXAMINATIONS"},
            // Finance
            {"finance:read",   "View Finance",           "FINANCE"},
            {"finance:write",  "Manage Finance",         "FINANCE"},
            {"finance:delete", "Delete Finance Records", "FINANCE"},
            // HR
            {"hr:read",    "View HR Records",            "HR"},
            {"hr:write",   "Manage HR Records",          "HR"},
            // Communication
            {"communication:read",  "View Messages",     "COMMUNICATION"},
            {"communication:write", "Send Messages",     "COMMUNICATION"},
            // Reports
            {"reports:read",   "View Reports",           "REPORTS"},
            {"reports:export", "Export Reports",         "REPORTS"},
            // Admin
            {"users:read",   "View Users",               "ADMIN"},
            {"users:write",  "Manage Users",             "ADMIN"},
            {"users:delete", "Delete Users",             "ADMIN"},
            {"campus:manage","Manage Campus",            "ADMIN"},
            {"system:config","System Configuration",     "ADMIN"},
        };

        List<Permission> result = new ArrayList<>();
        for (int i = 0; i < perms.length; i++) {
            String id = "perm-" + String.format("%03d", i + 1);
            if (permissionRepository.existsById(id)) {
                result.add(permissionRepository.findById(id).get());
                continue;
            }
            Permission p = Permission.builder()
                    .id(id)
                    .code(perms[i][0])
                    .displayName(perms[i][1])
                    .category(perms[i][2])
                    .build();
            permissionRepository.saveAndFlush(p);
            result.add(p);
        }
        return result;
    }

    private Role seedRole(String name, String displayName, String description,
                          boolean isSystem, List<Permission> perms) {
        String id = "role-" + name.toLowerCase().replace("_", "-");
        return roleRepository.findByName(name).orElseGet(() -> {
            Role role = Role.builder()
                    .id(id)
                    .name(name)
                    .displayName(displayName)
                    .description(description)
                    .isSystem(isSystem)
                    .permissions(new java.util.HashSet<>(perms))
                    .build();
            return roleRepository.save(role);
        });
    }

    private void seedUser(String email, String password, String fullName,
                          String orgId, String campusId, Set<Role> roles) {
        if (userRepository.existsByEmail(email)) return;
        User user = User.builder()
                .id("usr-" + email.split("@")[0].replace(".", "-"))
                .organizationId(orgId)
                .email(email)
                .passwordHash(passwordEncoder.encode(password))
                .fullName(fullName)
                .defaultCampusId(campusId)
                .status("ACTIVE")
                .roles(roles)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
        userRepository.save(user);
        log.info("[DataSeeder]  → Created user: {} ({})", email, roles.iterator().next().getName());
    }
}
