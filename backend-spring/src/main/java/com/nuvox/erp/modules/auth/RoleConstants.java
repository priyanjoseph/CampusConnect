package com.nuvox.erp.modules.auth;

import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.User;
import org.springframework.util.StringUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Canonical role constants and helpers shared across authentication and authorization checks.
 */
public final class RoleConstants {

    public static final Set<String> DECOMMISSIONED_ROLES = Set.of("PRINCIPAL", "HR", "PARENT");

    public static final List<String> ACTIVE_ROLE_PRECEDENCE = List.of(
            "SUPER_ADMIN",
            "ADMIN",
            "SCHOOL_ADMIN",
            "TEACHER",
            "ACCOUNTANT",
            "STUDENT"
    );

    public static final Set<String> ACTIVE_ROLES = Set.copyOf(ACTIVE_ROLE_PRECEDENCE);

    private RoleConstants() {
    }

    public static String normalize(String roleName) {
        return roleName == null ? "" : roleName.trim().toUpperCase(Locale.ROOT);
    }

    public static boolean isDecommissioned(String roleName) {
        return DECOMMISSIONED_ROLES.contains(normalize(roleName));
    }

    public static boolean isAllowedActiveRole(String roleName) {
        String normalized = normalize(roleName);
        return ACTIVE_ROLES.contains(normalized) && !DECOMMISSIONED_ROLES.contains(normalized);
    }

    public static List<String> extractActiveRoles(User user) {
        if (user == null || user.getRoles() == null) {
            return List.of();
        }
        List<String> active = new ArrayList<>();
        for (Role role : user.getRoles()) {
            if (role == null || !StringUtils.hasText(role.getName())) {
                continue;
            }
            String normalized = normalize(role.getName());
            if (isAllowedActiveRole(normalized) && !active.contains(normalized)) {
                active.add(normalized);
            }
        }
        return active;
    }

    public static String resolvePrimaryActiveRole(User user) {
        List<String> active = extractActiveRoles(user);
        for (String candidate : ACTIVE_ROLE_PRECEDENCE) {
            if (active.contains(candidate)) {
                return candidate;
            }
        }
        return null;
    }
}
