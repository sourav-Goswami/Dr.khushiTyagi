package com.mittimoney.auth.application;

import com.mittimoney.form.application.FormService;
import com.mittimoney.form.domain.Placement;
import com.mittimoney.shared.error.UnauthorizedException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.security.JwtService;
import com.mittimoney.shared.security.RateLimiter;
import com.mittimoney.user.application.UserService;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final int MAX_LOGIN_ATTEMPTS = 8;
    private static final Duration LOGIN_WINDOW = Duration.ofMinutes(15);
    private static final int MAX_SIGNUPS_PER_IP = 5;
    private static final Duration SIGNUP_WINDOW = Duration.ofHours(1);

    private final UserRepository userRepository;
    private final UserService userService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final RateLimiter rateLimiter;
    private final FormService formService;
    private final Clock clock;

    /** Compared against when the email is unknown, so response time doesn't reveal which emails exist. */
    private volatile String dummyHash;

    @Transactional
    public Session register(String email, String password, String fullName, String phone, Map<String, Object> answers,
                            String locale, String clientIp) {
        rateLimiter.check("signup:" + clientIp, MAX_SIGNUPS_PER_IP, SIGNUP_WINDOW);
        // The Sign up form from Admin → Forms: it may require the phone, hide it, or ask more questions.
        Map<String, String> system = new HashMap<>();
        system.put("fullName", fullName);
        system.put("email", email);
        system.put("phone", phone);
        system.put("password", password);
        FormService.Checked checked = formService.check(Placement.SIGNUP, answers, system);
        String keptPhone = checked.hidden().contains("phone") ? null : phone;
        User user = userService.registerInvestor(email, password, fullName, keptPhone);
        userRepository.flush();
        formService.record(checked.formId(), checked.answers(), null, user.getId(), locale);
        return startSession(user);
    }

    @Transactional
    public Session login(String email, String password, String clientIp) {
        String key = "login:" + clientIp + ":" + User.normalizeEmail(email);
        rateLimiter.check(key, MAX_LOGIN_ATTEMPTS, LOGIN_WINDOW);
        User user = userRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
        boolean passwordMatches = passwordEncoder.matches(password, user == null ? dummyHash() : user.getPasswordHash());
        if (user == null || !passwordMatches) {
            throw new UnauthorizedException("BAD_CREDENTIALS", "Incorrect email or password");
        }
        if (!user.isActive()) {
            throw new UnauthorizedException("ACCOUNT_DISABLED", "This account has been disabled. Contact support.");
        }
        rateLimiter.reset(key);
        return startSession(user);
    }

    @Transactional(noRollbackFor = UnauthorizedException.class)
    public Session refresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new UnauthorizedException("SESSION_EXPIRED", "Please sign in again");
        }
        User user = userRepository.findById(refreshTokenService.consume(refreshToken))
                .filter(User::isActive)
                .orElseThrow(() -> new UnauthorizedException("SESSION_EXPIRED", "Please sign in again"));
        return startSession(user);
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken != null && !refreshToken.isBlank()) {
            refreshTokenService.revoke(refreshToken);
        }
    }

    private String dummyHash() {
        if (dummyHash == null) {
            dummyHash = passwordEncoder.encode("not-a-real-password");
        }
        return dummyHash;
    }

    private Session startSession(User user) {
        user.recordLogin(clock.instant());
        AuthenticatedUser principal = new AuthenticatedUser(user.getId(), user.getEmail(), user.getRole());
        return new Session(user, jwtService.issueAccessToken(principal), jwtService.accessTokenTtlSeconds(),
                refreshTokenService.issue(user.getId()));
    }

    public record Session(User user, String accessToken, long expiresInSeconds, String refreshToken) {
    }
}
