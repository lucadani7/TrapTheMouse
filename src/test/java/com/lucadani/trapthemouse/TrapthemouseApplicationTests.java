package com.lucadani.trapthemouse;

import static org.junit.jupiter.api.Assertions.*;

import com.lucadani.trapthemouse.endpoint.PlayerStatsEndpoint;
import com.lucadani.trapthemouse.model.Difficulty;
import com.lucadani.trapthemouse.persistence.PlayerProfileEntity;
import com.lucadani.trapthemouse.persistence.PlayerProfileRepository;
import com.lucadani.trapthemouse.security.AuthenticatedPlayerContext;
import com.lucadani.trapthemouse.security.AuthenticatedPlayerContext.ClerkUserInfo;
import com.lucadani.trapthemouse.service.PlayerStatsService;
import jakarta.persistence.EntityManager;
import java.util.List;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(
    properties = {
      "spring.datasource.url=jdbc:tc:postgresql:18-alpine:///trapthemouse_test",
      "spring.datasource.driver-class-name=org.testcontainers.jdbc.ContainerDatabaseDriver",
      "spring.datasource.username=test",
      "spring.datasource.password=test",
      "app.clerk.issuer-uri=",
      "vaadin.launch-browser=false"
    })
class TrapthemouseApplicationTests {

  @Test
  void baselineIsAppliedOnce(@Autowired Flyway flyway) {
    assertEquals("1", flyway.info().current().getVersion().getVersion());
    assertEquals(0, flyway.migrate().migrationsExecuted);
  }

  @Test
  void databaseRejectsDuplicateSubjectsAndInvalidBalances(@Autowired JdbcTemplate jdbc) {
    var insert = "INSERT INTO player_profiles (clerk_user_id, display_name) VALUES (?, ?)";
    jdbc.update(insert, "unique_subject", "Guest");
    try {
      assertThrows(
          DataIntegrityViolationException.class,
          () -> jdbc.update(insert, "unique_subject", "Other name"));
      assertThrows(
          DataIntegrityViolationException.class,
          () ->
              jdbc.update(
                  "UPDATE player_profiles SET ai_score = -1 WHERE clerk_user_id = 'unique_subject'"));
      assertThrows(
          DataIntegrityViolationException.class,
          () ->
              jdbc.update(
                  "UPDATE player_profiles SET pvp_rating = -1 WHERE clerk_user_id = 'unique_subject'"));
    } finally {
      jdbc.update("DELETE FROM player_profiles WHERE clerk_user_id = 'unique_subject'");
    }
  }

  @Test
  @Transactional
  void profilesRoundTripIndependently(
      @Autowired PlayerProfileRepository profiles, @Autowired EntityManager em) {
    var first = new PlayerProfileEntity("user_google", "Same name", null);
    first.recordMultiplayerForfeit(Difficulty.HARD, 2);
    first.recordTrainingMatch(Difficulty.EASY, true, 6);
    first.recordDailyPuzzleOutcome("2026-12-18", "2026-12-17", Difficulty.MEDIUM, true, 8);
    profiles.save(first);
    profiles.saveAndFlush(new PlayerProfileEntity("user_discord", "Same name", null));
    em.clear();

    var saved = profiles.findById("user_google").orElseThrow();
    assertEquals(-1953, saved.getPvpRating());
    assertEquals("1953 DMZ", saved.getLeague());
    assertEquals(1, saved.getDmzForfeitCount());
    assertEquals(25, saved.getAiScore());
    assertEquals(6, saved.getStats().get(Difficulty.EASY).getBestMoves());
    assertEquals("2026-12-18", saved.getLastDailyAttemptedDate());
    assertEquals("2026-12-18", saved.getLastDailySolvedDate());
    assertNotNull(saved.getLastDailySolvedAt());
    assertEquals(1, saved.getDailyPuzzleStreak());
    var other = profiles.findById("user_discord").orElseThrow();
    assertEquals(0, other.getPvpRating());
    assertTrue(other.getStats().isEmpty());
  }

  // Simulate the authenticated principal after JWT validation. Provider labels are not profile
  // keys.
  private ClerkUserInfo principal(String subject, String provider) {
    var jwt =
        Jwt.withTokenValue("test")
            .header("alg", "RS256")
            .subject(subject)
            .claim("email", "shared@example.invalid")
            .claim("provider", provider)
            .build();
    var context = SecurityContextHolder.createEmptyContext();
    context.setAuthentication(new JwtAuthenticationToken(jwt, List.of()));
    SecurityContextHolder.setContext(context);
    try {
      return AuthenticatedPlayerContext.currentUser().orElseThrow();
    } finally {
      SecurityContextHolder.clearContext();
    }
  }

  @Test
  @Transactional
  void distinctSubjectsKeepSeparateScoresAndBadges(
      @Autowired PlayerStatsService stats,
      @Autowired PlayerProfileRepository profiles,
      @Autowired EntityManager em) {
    var google = principal("test_google", "google");
    var facebook = principal("test_facebook", "facebook");
    var discord = principal("test_discord", "discord");
    var email = principal("test_email", "email");
    stats.recordMultiplayerMatch(google, null, Difficulty.HARD, false, 1, google.userId());
    stats.recordTrainingMatch(
        facebook.userId(), facebook.displayName(), null, Difficulty.EASY, true, 6);
    stats.recordDailyPuzzleResult(discord, "2026-12-18", "2026-12-17", Difficulty.MEDIUM, true, 7);
    stats.getOrCreateProfile(email, null, null);
    profiles.flush();
    em.clear();

    assertEquals(4, profiles.count());
    var forfeiter = profiles.findById(google.userId()).orElseThrow();
    assertEquals(-1953, forfeiter.getPvpRating());
    assertEquals("1953 DMZ", forfeiter.getLeague());
    assertEquals(0, forfeiter.getAiScore());
    assertEquals(10, profiles.findById(facebook.userId()).orElseThrow().getAiScore());
    assertEquals(15, profiles.findById(discord.userId()).orElseThrow().getAiScore());
    assertEquals(0, profiles.findById(email.userId()).orElseThrow().getAiScore());
    for (var user : List.of(facebook, discord, email)) {
      var saved = profiles.findById(user.userId()).orElseThrow();
      assertEquals("Bronze", saved.getLeague());
      assertEquals(0, saved.getPvpRating());
      assertEquals(0, saved.getDmzForfeitCount());
      assertEquals(user.equals(discord) ? 1 : 0, saved.getDailyPuzzleStreak());
    }
  }

  @Test
  @Transactional
  void linkedMethodsWithOneSubjectShareOneProfile(
      @Autowired PlayerStatsService stats, @Autowired PlayerProfileRepository profiles) {
    var google = principal("test_linked", "google");
    var discord = principal("test_linked", "discord");
    stats.recordTrainingMatch(
        google.userId(), google.displayName(), null, Difficulty.EASY, true, 5);
    assertEquals(10, stats.getOrCreateProfile(discord, null, null).aiScore());
    stats.recordTrainingMatch(
        discord.userId(), discord.displayName(), null, Difficulty.MEDIUM, true, 5);
    assertEquals(25, stats.getOrCreateProfile(google, null, null).aiScore());
    assertEquals(1, profiles.count());
  }

  @Test
  @Transactional
  void guestResultsDoNotCreateOrSeedAnAccount(
      @Autowired PlayerStatsEndpoint endpoint,
      @Autowired PlayerStatsService stats,
      @Autowired PlayerProfileRepository profiles) {
    assertNull(endpoint.getMyAccountStats("Guest", null));
    stats.recordTrainingMatch(null, "Guest", null, Difficulty.HARD, true, 2);
    stats.recordDailyPuzzleResult(null, "2026-12-18", "2026-12-17", Difficulty.MEDIUM, true, 4);
    stats.recordMultiplayerMatch(null, null, Difficulty.HARD, false, 1, null);
    assertEquals(0, profiles.count());
    var fresh = stats.getOrCreateProfile(principal("test_fresh", "google"), null, null);
    assertEquals(0, fresh.totalPlayed());
    assertEquals(0, fresh.aiScore());
    assertEquals(0, fresh.pvpRating());
    assertEquals("Bronze", fresh.league());
  }
}
