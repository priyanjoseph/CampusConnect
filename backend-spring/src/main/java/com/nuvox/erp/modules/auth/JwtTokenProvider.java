package com.nuvox.erp.modules.auth;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;
import java.util.List;

@Component
public class JwtTokenProvider {

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.expiration:86400000}")
    private long jwtExpirationInMs;

    SecretKey getSigningKey() {
        String rawSecret = jwtSecret == null ? "" : jwtSecret.trim();
        if (rawSecret.isEmpty()) {
            throw new IllegalStateException("JWT secret must be configured.");
        }
        byte[] keyBytes;
        try {
            byte[] decoded = Base64.getDecoder().decode(rawSecret);
            keyBytes = decoded.length >= 32 ? decoded : rawSecret.getBytes(StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ex) {
            keyBytes = rawSecret.getBytes(StandardCharsets.UTF_8);
        }
        return Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateToken(String userId, String email, List<String> roles, List<String> permissions, String campusId) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + jwtExpirationInMs);

        return Jwts.builder()
                .subject(userId)
                .claim("email", email)
                .claim("roles", roles)
                .claim("permissions", permissions)
                .claim("campus_id", campusId)
                .issuedAt(now)
                .expiration(expiryDate)
                .signWith(getSigningKey())
                .compact();
    }

    public Claims parseClaims(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(getSigningKey())
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (JwtException | IllegalArgumentException ex) {
            return null;
        }
    }

    public Claims parseAccessTokenClaims(String token) {
        Claims claims = parseClaims(token);
        if (claims == null) {
            return null;
        }
        Object tokenType = claims.get("type");
        if (tokenType != null && "refresh".equalsIgnoreCase(tokenType.toString().trim())) {
            return null;
        }
        String subject = claims.getSubject();
        if (subject == null || subject.trim().isEmpty()) {
            return null;
        }
        return claims;
    }

    public String getUserIdFromToken(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
        return claims.getSubject();
    }

    public boolean validateToken(String authToken) {
        return parseClaims(authToken) != null;
    }

    public boolean validateAccessToken(String authToken) {
        return parseAccessTokenClaims(authToken) != null;
    }
}

