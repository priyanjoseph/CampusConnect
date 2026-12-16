package com.nuvox.erp.modules.auth;

import com.nuvox.erp.modules.users.Permission;
import com.nuvox.erp.modules.users.Role;
import com.nuvox.erp.modules.users.User;
import com.nuvox.erp.modules.users.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtTokenProvider jwtTokenProvider;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String token = getJwtFromRequest(request);

        if (StringUtils.hasText(token)) {
            Claims claims = jwtTokenProvider.parseAccessTokenClaims(token);
            if (claims != null) {
                authenticateFromUserRecord(claims.getSubject(), request);
            }
        }

        filterChain.doFilter(request, response);
    }

    private void authenticateFromUserRecord(String userId, HttpServletRequest request) {
        User user = userRepository.findById(userId).orElse(null);
        if (user == null || !Boolean.TRUE.equals(user.getIsActive()) || !"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            return;
        }

        Set<GrantedAuthority> authorities = resolveAuthorities(user);
        if (authorities.isEmpty()) {
            return;
        }

        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                user.getId(), null, authorities);
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private Set<GrantedAuthority> resolveAuthorities(User user) {
        Set<GrantedAuthority> authorities = new LinkedHashSet<>();
        if (user.getRoles() == null) {
            return authorities;
        }

        boolean hasActiveRole = false;
        for (Role role : user.getRoles()) {
            if (role == null || !StringUtils.hasText(role.getName())) {
                continue;
            }
            String normalizedRole = RoleConstants.normalize(role.getName());
            if (RoleConstants.isDecommissioned(normalizedRole)) {
                continue;
            }
            hasActiveRole = true;
            authorities.add(new SimpleGrantedAuthority("ROLE_" + normalizedRole));

            if (role.getPermissions() != null) {
                for (Permission permission : role.getPermissions()) {
                    if (permission != null && StringUtils.hasText(permission.getCode())) {
                        authorities.add(new SimpleGrantedAuthority(permission.getCode().trim()));
                    }
                }
            }
        }

        return hasActiveRole ? authorities : Set.of();
    }

    private String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}

