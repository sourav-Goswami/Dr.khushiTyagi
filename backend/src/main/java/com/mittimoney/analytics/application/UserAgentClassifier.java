package com.mittimoney.analytics.application;

import com.mittimoney.analytics.domain.DeviceType;
import org.springframework.stereotype.Component;
import ua_parser.Client;
import ua_parser.Parser;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/** Turns a browser's user-agent string into device type, model, operating system and browser. */
@Component
public class UserAgentClassifier {

    private static final int CACHE_SIZE = 2_000;
    private static final Pattern TABLET = Pattern.compile("(?i)ipad|tablet|kindle|silk/|playbook|android(?!.*mobile)");
    private static final Pattern MOBILE = Pattern.compile("(?i)mobi|iphone|ipod|windows phone|blackberry|opera mini");
    private static final Pattern BOT = Pattern.compile(
            "(?i)bot\\b|bot/|crawl|spider|slurp|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp/|curl/|wget/"
                    + "|python-|java/|okhttp|go-http|node-fetch|axios/");

    /** What a user agent says about the visitor's device; {@code bot} visits are not recorded. */
    public record Environment(DeviceType deviceType, String deviceModel, String os, String osVersion, String browser,
                              String browserVersion, boolean bot) {
    }

    private final Parser parser = new Parser();
    private final Map<String, Environment> cache = Collections.synchronizedMap(new LinkedHashMap<>(256, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Environment> eldest) {
            return size() > CACHE_SIZE;
        }
    });

    /**
     * @param touch whether the browser reported a touch screen — iPads present themselves as desktop Safari, and
     *              this is how they are told apart
     */
    public Environment classify(String userAgent, boolean touch) {
        String ua = userAgent == null ? "" : userAgent.length() > 512 ? userAgent.substring(0, 512) : userAgent;
        Environment env = cache.computeIfAbsent(ua, this::parse);
        if (touch && env.deviceType() == DeviceType.DESKTOP && "macOS".equals(env.os())) {
            // Desktop-mode Safari reports a macOS version, which says nothing about the iPad.
            return new Environment(DeviceType.TABLET, "iPad", "iPadOS", null, env.browser(), env.browserVersion(), env.bot());
        }
        return env;
    }

    private Environment parse(String ua) {
        if (ua.isBlank()) {
            return new Environment(DeviceType.DESKTOP, null, null, null, null, null, true);
        }
        Client client = parser.parse(ua);
        DeviceType type = TABLET.matcher(ua).find() ? DeviceType.TABLET
                : MOBILE.matcher(ua).find() ? DeviceType.MOBILE : DeviceType.DESKTOP;
        String model = client.device.family;
        boolean bot = BOT.matcher(ua).find() || "Spider".equals(model);
        if (model == null || "Other".equals(model) || "Spider".equals(model) || "K".equals(model)) {
            model = null;
        }
        return new Environment(type, cap(model, 60), cap(osName(client.os.family), 40), cap(version(client.os.major, client.os.minor), 20),
                cap(browserName(client.userAgent.family), 40), cap(client.userAgent.major, 20), bot);
    }

    private static String osName(String family) {
        if (family == null || "Other".equals(family)) {
            return null;
        }
        return switch (family) {
            case "Mac OS X" -> "macOS";
            case "Chrome OS" -> "ChromeOS";
            default -> family;
        };
    }

    /** "Chrome Mobile", "Mobile Safari", "Chrome Mobile iOS" … are the same browsers as on desktop. */
    private static String browserName(String family) {
        if (family == null || "Other".equals(family)) {
            return null;
        }
        String name = family.replace("Chrome Mobile iOS", "Chrome").replace("Chrome Mobile WebView", "Android WebView")
                .replace("Mobile Safari UI/WKWebView", "Safari (in-app)").replace("Mobile Safari", "Safari")
                .replace(" Mobile", "").replace("Firefox iOS", "Firefox").replace("Edge iOS", "Edge");
        return name.isBlank() ? null : name.trim();
    }

    private static String version(String major, String minor) {
        if (major == null) {
            return null;
        }
        return minor == null || minor.isBlank() ? major : major + "." + minor;
    }

    private static String cap(String value, int max) {
        return value == null ? null : value.length() > max ? value.substring(0, max) : value;
    }
}
