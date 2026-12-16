package com.lucadani.trapthemouse.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtDecoders;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Value("${app.clerk.issuer-uri:}")
    private String clerkIssuerUri;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .headers(headers -> headers.frameOptions(HeadersConfigurer.FrameOptionsConfig::sameOrigin))
            .authorizeHttpRequests(auth -> auth
                .anyRequest().permitAll()
            );

        if (clerkIssuerUri != null && !clerkIssuerUri.isBlank()) {
            http.oauth2ResourceServer(oauth2 -> oauth2
                .jwt(jwt -> jwt.decoder(clerkJwtDecoder()))
            );
        }

        return http.build();
    }

    @Bean
    public JwtDecoder clerkJwtDecoder() {
        if (clerkIssuerUri == null || clerkIssuerUri.isBlank()) {
            return token -> {
                throw new IllegalStateException("Clerk issuer URI is not configured.");
            };
        }
        return JwtDecoders.fromIssuerLocation(clerkIssuerUri.trim());
    }
}
