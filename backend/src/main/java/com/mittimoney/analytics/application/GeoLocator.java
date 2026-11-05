package com.mittimoney.analytics.application;

import com.maxmind.db.CHMCache;
import com.maxmind.db.Reader;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import java.io.File;
import java.io.IOException;
import java.net.InetAddress;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Pattern;

/**
 * Approximate location of an IP address from an offline city database (no network calls, nothing leaves the
 * server). The IP itself is never stored — only what this returns. Country is reliable; in India the city is often
 * the mobile network's hub rather than the visitor's own, so dashboards lean on country and state.
 * <p>
 * The database is refreshed monthly by {@code deploy/update-geoip.sh}; a new file is picked up within the hour,
 * without a restart.
 */
@Slf4j
@Component
public class GeoLocator {

    /** Numeric IPv4 / IPv6 only, so a malformed value can never trigger a DNS lookup. */
    private static final Pattern IP = Pattern.compile("^[0-9a-fA-F:.]{2,45}$");

    public record Location(String countryCode, String country, String region, String city) {
        public static final Location UNKNOWN = new Location(null, null, null, null);
    }

    private final String path;
    private final AtomicReference<Reader> reader = new AtomicReference<>();
    private volatile long loadedVersion;

    public GeoLocator(AnalyticsProperties properties) {
        this.path = properties.geoipDatabase();
        reload();
    }

    /** Opens the database again when the file on disk has been replaced (the monthly refresh). */
    @Scheduled(fixedDelayString = "PT1H", initialDelayString = "PT1H")
    void reload() {
        if (!StringUtils.hasText(path) || !new File(path).isFile()) {
            if (loadedVersion == 0) {
                log.info("No IP location database configured; analytics will record visits without a location");
            }
            return;
        }
        long version = new File(path).lastModified();
        if (version == loadedVersion) {
            return;
        }
        Reader fresh = open(path);
        if (fresh != null) {
            Reader previous = reader.getAndSet(fresh);
            loadedVersion = version;
            closeQuietly(previous);
        }
    }

    private static Reader open(String path) {
        try {
            Reader reader = new Reader(new File(path), Reader.FileMode.MEMORY_MAPPED, new CHMCache());
            log.info("IP location database loaded: {} ({})", reader.getMetadata().databaseType(), path);
            return reader;
        } catch (IOException | RuntimeException e) {
            log.warn("Could not open the IP location database at {}; recording visits without a location", path, e);
            return null;
        }
    }

    public Location locate(String ip) {
        Reader reader = this.reader.get();
        if (reader == null || ip == null || !IP.matcher(ip).matches()) {
            return Location.UNKNOWN;
        }
        try {
            InetAddress address = InetAddress.getByName(ip);
            if (address.isLoopbackAddress() || address.isSiteLocalAddress() || address.isLinkLocalAddress()
                    || address.isAnyLocalAddress()) {
                return Location.UNKNOWN;
            }
            @SuppressWarnings("unchecked")
            Map<String, Object> record = reader.get(address, Map.class);
            if (record == null) {
                return Location.UNKNOWN;
            }
            return new Location(cap(text(record, "country", "iso_code"), 2), cap(name(record.get("country")), 80),
                    cap(name(first(record.get("subdivisions"))), 80), cap(name(record.get("city")), 80));
        } catch (IOException | RuntimeException e) {
            log.debug("IP location lookup failed", e);
            return Location.UNKNOWN;
        }
    }

    private static Object first(Object list) {
        return list instanceof List<?> items && !items.isEmpty() ? items.getFirst() : null;
    }

    /** The English name of a place record ({@code {"names": {"en": "Delhi"}}}). */
    private static String name(Object place) {
        if (place instanceof Map<?, ?> map && map.get("names") instanceof Map<?, ?> names && names.get("en") instanceof String en) {
            return en;
        }
        return null;
    }

    private static String text(Map<String, Object> record, String parent, String key) {
        return record.get(parent) instanceof Map<?, ?> map && map.get(key) instanceof String value ? value : null;
    }

    private static String cap(String value, int max) {
        return value == null ? null : value.length() > max ? value.substring(0, max) : value;
    }

    @PreDestroy
    void close() {
        closeQuietly(reader.getAndSet(null));
    }

    /** A lookup racing the monthly swap may miss its location (it returns UNKNOWN); nothing else is affected. */
    private static void closeQuietly(Reader reader) {
        if (reader == null) {
            return;
        }
        try {
            reader.close();
        } catch (IOException e) {
            log.debug("Closing the previous IP location database failed", e);
        }
    }
}
