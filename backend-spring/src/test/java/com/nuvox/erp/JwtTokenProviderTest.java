package com.nuvox.erp;

import com.nuvox.erp.modules.auth.JwtTokenProvider;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.WeakKeyException;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class JwtTokenProviderTest {

    private JwtTokenProvider createProvider(String secret) {
        JwtTokenProvider provider = new JwtTokenProvider();
        ReflectionTestUtils.setField(provider, "jwtSecret", secret);
        ReflectionTestUtils.setField(provider, "jwtExpirationInMs", 3600000L);
        return provider;
    }

    @Test
    void testBase64SecretAtLeast32BytesMatchesDecodedKeyForFastApiTokens() {
        byte[] rawKeyBytes = "0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8);
        String base64Secret = Base64.getEncoder().encodeToString(rawKeyBytes);
        JwtTokenProvider provider = createProvider(base64Secret);

        // Simulate FastAPI PyJWT / python-jose HS256 token signed with decoded bytes
        SecretKey fastApiKey = Keys.hmacShaKeyFor(rawKeyBytes);
        String fastApiToken = Jwts.builder()
                .subject("usr-teacher")
                .claim("email", "teacher@campusconnect.edu")
                .claim("jti", "jti-123")
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(fastApiKey, Jwts.SIG.HS256)
                .compact();

        Claims claims = provider.parseAccessTokenClaims(fastApiToken);
        assertNotNull(claims);
        assertEquals("usr-teacher", claims.getSubject());
        assertEquals("teacher@campusconnect.edu", claims.get("email", String.class));
        assertTrue(provider.validateAccessToken(fastApiToken));
    }

    @Test
    void testNonBase64SecretUsesUtf8BytesMatchingFastApiFallback() {
        String nonBase64Secret = "dev-only-override-via-env-not-for-prod"; // contains '-', >= 32 bytes
        JwtTokenProvider provider = createProvider(nonBase64Secret);

        SecretKey fastApiKey = Keys.hmacShaKeyFor(nonBase64Secret.getBytes(StandardCharsets.UTF_8));
        String fastApiToken = Jwts.builder()
                .subject("usr-student")
                .claim("email", "student@campusconnect.edu")
                .claim("jti", "jti-456")
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(fastApiKey, Jwts.SIG.HS256)
                .compact();

        Claims claims = provider.parseAccessTokenClaims(fastApiToken);
        assertNotNull(claims);
        assertEquals("usr-student", claims.getSubject());
    }

    @Test
    void testShortBase64SecretFallsBackToUtf8BytesWhenDecodedUnder32Bytes() {
        // 27 bytes when decoded, but 36 ASCII/UTF-8 bytes raw -> FastAPI falls back to raw UTF-8 bytes
        String shortDecodedBase64 = Base64.getEncoder().encodeToString("0123456789abcdef0123456789a".getBytes(StandardCharsets.UTF_8));
        assertEquals(36, shortDecodedBase64.length());
        JwtTokenProvider provider = createProvider(shortDecodedBase64);

        SecretKey fastApiFallbackKey = Keys.hmacShaKeyFor(shortDecodedBase64.getBytes(StandardCharsets.UTF_8));
        String fastApiToken = Jwts.builder()
                .subject("usr-accountant")
                .claim("email", "accountant@campusconnect.edu")
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(fastApiFallbackKey, Jwts.SIG.HS256)
                .compact();

        assertNotNull(provider.parseAccessTokenClaims(fastApiToken));
    }

    @Test
    void testBlankOrWeakSecretRejected() {
        JwtTokenProvider blankProvider = createProvider("   ");
        assertThrows(IllegalStateException.class, () ->
                blankProvider.generateToken("u1", "u1@test.edu", List.of("TEACHER"), List.of(), "c1"));

        JwtTokenProvider weakProvider = createProvider("too-short-secret");
        assertThrows(WeakKeyException.class, () ->
                weakProvider.generateToken("u1", "u1@test.edu", List.of("TEACHER"), List.of(), "c1"));
    }

    @Test
    void testRefreshTokenRejectedByAccessPathWhilePreservingGeneralSignatureValidation() {
        String base64Secret = Base64.getEncoder().encodeToString("0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8));
        JwtTokenProvider provider = createProvider(base64Secret);
        SecretKey signingKey = Keys.hmacShaKeyFor(Base64.getDecoder().decode(base64Secret));

        String refreshToken = Jwts.builder()
                .subject("usr-teacher")
                .claim("type", "refresh")
                .claim("jti", "jti-refresh-1")
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();

        assertTrue(provider.validateToken(refreshToken));
        assertFalse(provider.validateAccessToken(refreshToken));
        assertNull(provider.parseAccessTokenClaims(refreshToken));

        // Legitimate access token with extra claims must remain accepted
        String accessWithExtraClaims = Jwts.builder()
                .subject("usr-teacher")
                .claim("email", "teacher@campusconnect.edu")
                .claim("type", "access")
                .claim("jti", "jti-access-1")
                .expiration(Date.from(Instant.now().plusSeconds(600)))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();

        assertTrue(provider.validateAccessToken(accessWithExtraClaims));
        assertNotNull(provider.parseAccessTokenClaims(accessWithExtraClaims));
    }
}
