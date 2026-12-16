package com.lucadani.trapthemouse.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.Optional;

public final class AuthenticatedPlayerContext {

    public record ClerkUserInfo(String userId, String displayName, String avatarUrl) {}

    private AuthenticatedPlayerContext() {
    }

    public static Optional<ClerkUserInfo> currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof Jwt jwt) {
            String userId = jwt.getSubject();
            if (userId == null || userId.isBlank()) {
                return Optional.empty();
            }
            String name = firstNonBlank(
                jwt.getClaimAsString("name"),
                jwt.getClaimAsString("full_name"),
                jwt.getClaimAsString("username"),
                jwt.getClaimAsString("email"),
                "Trapper"
            );
            String avatar = firstNonBlank(
                jwt.getClaimAsString("picture"),
                jwt.getClaimAsString("image_url")
            );
            return Optional.of(new ClerkUserInfo(userId, name, avatar));
        }
        return Optional.empty();
    }

    private static String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v;
            }
        }
        return null;
    }
}
