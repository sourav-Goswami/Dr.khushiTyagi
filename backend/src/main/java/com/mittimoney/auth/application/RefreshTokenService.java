package com.mittimoney.auth.application;

import com.mittimoney.auth.domain.RefreshToken;
import com.mittimoney.auth.domain.RefreshTokenRepository;
import com.mittimoney.shared.error.UnauthorizedException;
import com.mittimoney.shared.security.SecurityProperties;
import com.mittimoney.user.application.UserService.UserCredentialsRevoked;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

/**
 * Rotating refresh tokens with reuse detection: presenting an already-rotated token revokes every
 * session of that user, since it signals the token was stolen.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository repository;
    private final SecurityProperties properties;
    private final Clock clock;

    @Transactional
    public String issue(UUID userId) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        repository.save(new RefreshToken(userId, hash(raw), clock.instant().plus(properties.refreshTokenTtl())));
        return raw;
    }

    /** Consumes a refresh token and returns the user it belongs to. */
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public UUID consume(String raw) {
        RefreshToken token = repository.findByTokenHash(hash(raw))
                .orElseThrow(RefreshTokenService::invalid);
        Instant now = clock.instant();
        if (token.isRevoked()) {
            log.warn("Refresh token reuse detected for user {} — revoking all sessions", token.getUserId());
            repository.revokeAllForUser(token.getUserId(), now);
            throw invalid();
        }
        if (!token.isUsable(now)) {
            throw invalid();
        }
        token.revoke(now);
        return token.getUserId();
    }

    @Transactional
    public void revoke(String raw) {
        repository.findByTokenHash(hash(raw)).ifPresent(token -> token.revoke(clock.instant()));
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    @TransactionalEventListener
    public void onCredentialsRevoked(UserCredentialsRevoked event) {
        repository.revokeAllForUser(event.userId(), clock.instant());
    }

    public Duration ttl() {
        return properties.refreshTokenTtl();
    }

    @Scheduled(cron = "0 30 3 * * *")
    @Transactional
    public void purgeExpired() {
        int removed = repository.deleteExpiredBefore(clock.instant().minus(Duration.ofDays(1)));
        if (removed > 0) {
            log.info("Purged {} expired refresh tokens", removed);
        }
    }

    private static UnauthorizedException invalid() {
        return new UnauthorizedException("SESSION_EXPIRED", "Your session has expired. Please sign in again.");
    }

    private static String hash(String raw) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
