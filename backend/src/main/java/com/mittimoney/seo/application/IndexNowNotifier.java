package com.mittimoney.seo.application;

import com.mittimoney.seo.SeoProperties;
import com.mittimoney.shared.security.SecurityProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Tells Bing (and the other IndexNow search engines) the moment a public page is added or changes, instead of waiting
 * for their next crawl. Every hour it compares the sitemap with what it saw last; on startup it reports pages changed
 * in the last few days. Off unless the site has a public address.
 */
@Slf4j
@Component
public class IndexNowNotifier {

    private static final URI ENDPOINT = URI.create("https://api.indexnow.org/indexnow");
    private static final Duration RECENT = Duration.ofDays(3);

    private final SeoService seoService;
    private final SeoProperties properties;
    private final JsonMapper jsonMapper;
    private final Clock clock;
    private final String key;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final Map<String, Instant> seen = new ConcurrentHashMap<>();
    private volatile boolean primed;

    public IndexNowNotifier(SeoService seoService, SeoProperties properties, SecurityProperties security, JsonMapper jsonMapper, Clock clock) {
        this.seoService = seoService;
        this.properties = properties;
        this.jsonMapper = jsonMapper;
        this.clock = clock;
        this.key = derive(security.jwtSecret());
    }

    /** A stable key, derived one way from a server secret, so it needs no setting and reveals nothing. */
    public String key() {
        return key;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        Thread.ofVirtual().name("indexnow").start(this::check);
    }

    @Scheduled(cron = "0 7 * * * *")
    public void check() {
        String base = properties.publicUrl() == null ? "" : properties.publicUrl().trim().replaceAll("/+$", "");
        if (!base.startsWith("https://") || base.contains("localhost")) {
            return;
        }
        try {
            Instant recent = clock.instant().minus(RECENT);
            List<String> changed = new ArrayList<>();
            for (SeoService.SitemapEntry entry : seoService.sitemap(base)) {
                Instant modified = entry.lastModified() == null ? Instant.EPOCH : entry.lastModified();
                for (boolean hindi : new boolean[] {false, true}) {
                    String url = SeoService.url(base, entry.path(), hindi);
                    Instant before = seen.put(url, modified);
                    boolean isNew = primed ? before == null || before.isBefore(modified) : modified.isAfter(recent);
                    if (isNew) {
                        changed.add(url);
                    }
                }
            }
            primed = true;
            if (!changed.isEmpty()) {
                submit(base, changed);
            }
        } catch (Exception ex) {
            log.warn("IndexNow check failed: {}", ex.getMessage());
        }
    }

    private void submit(String base, List<String> urls) throws Exception {
        String host = URI.create(base).getHost();
        String body = jsonMapper.writeValueAsString(Map.of("host", host, "key", key, "keyLocation", base + "/" + key + ".txt",
                "urlList", urls.subList(0, Math.min(urls.size(), 10_000))));
        HttpResponse<String> response = http.send(HttpRequest.newBuilder(ENDPOINT).timeout(Duration.ofSeconds(20))
                .header("Content-Type", "application/json; charset=utf-8")
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() / 100 == 2) {
            log.info("IndexNow: reported {} changed page(s)", urls.size());
        } else {
            log.warn("IndexNow: {} for {} page(s): {}", response.statusCode(), urls.size(), response.body());
            // Try again next hour.
            urls.forEach(seen::remove);
        }
    }

    private static String derive(String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal("indexnow".getBytes(StandardCharsets.UTF_8))).substring(0, 32);
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
