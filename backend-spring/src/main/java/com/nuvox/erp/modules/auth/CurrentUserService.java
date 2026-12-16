package com.nuvox.erp.modules.auth;

import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

/**
 * Resolves the current authenticated user strictly from Spring Security and the database.
 */
@Service
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            throw new AuthenticationCredentialsNotFoundException("Authentication required");
        }

        String userId = extractPrincipalId(authentication);
        if (!StringUtils.hasText(userId)) {
            throw new AuthenticationCredentialsNotFoundException("Authentication required");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthenticationCredentialsNotFoundException("Authenticated user not found"));

        if (!Boolean.TRUE.equals(user.getIsActive()) || !"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new AccessDeniedException("User account is inactive or disabled");
        }

        if (RoleConstants.extractActiveRoles(user).isEmpty()) {
            throw new AccessDeniedException("User has no active authorized roles");
        }

        return user;
    }

    public String getCurrentUserId() {
        return getCurrentUser().getId();
    }

    public String getCurrentUserFullName() {
        return getCurrentUser().getFullName();
    }

    public String getCurrentPrimaryRole() {
        String role = RoleConstants.resolvePrimaryActiveRole(getCurrentUser());
        if (!StringUtils.hasText(role)) {
            throw new AccessDeniedException("User has no active authorized roles");
        }
        return role;
    }

    private String extractPrincipalId(Authentication authentication) {
        Object principal = authentication.getPrincipal();
        if (principal instanceof UserDetails userDetails) {
            return userDetails.getUsername();
        }
        return authentication.getName();
    }
}
