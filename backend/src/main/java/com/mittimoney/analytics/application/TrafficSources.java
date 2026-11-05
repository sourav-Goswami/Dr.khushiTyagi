package com.mittimoney.analytics.application;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

/** Names where a visit came from: a campaign's utm_source if tagged, otherwise the referring site, else Direct. */
public final class TrafficSources {

    public static final String DIRECT = "Direct";

    /** Known sites by a fragment of their host (checked in order), and campaign spellings for them. */
    private static final Map<String, String> SITES = new LinkedHashMap<>();

    static {
        SITES.put("google.", "Google");
        SITES.put("bing.", "Bing");
        SITES.put("duckduckgo.", "DuckDuckGo");
        SITES.put("yahoo.", "Yahoo");
        SITES.put("whatsapp", "WhatsApp");
        SITES.put("wa.me", "WhatsApp");
        SITES.put("instagram", "Instagram");
        SITES.put("facebook", "Facebook");
        SITES.put("fb.", "Facebook");
        SITES.put("linkedin", "LinkedIn");
        SITES.put("lnkd.in", "LinkedIn");
        SITES.put("youtube", "YouTube");
        SITES.put("youtu.be", "YouTube");
        SITES.put("t.co", "X");
        SITES.put("twitter", "X");
        SITES.put("x.com", "X");
        SITES.put("telegram", "Telegram");
        SITES.put("t.me", "Telegram");
        SITES.put("mittimoney.com", "mittimoney.com");
    }

    private static final Map<String, String> CAMPAIGN_SOURCES = Map.of(
            "ig", "Instagram", "fb", "Facebook", "wa", "WhatsApp", "yt", "YouTube", "li", "LinkedIn", "tw", "X");

    private TrafficSources() {
    }

    public static String classify(String utmSource, String referrerHost) {
        if (utmSource != null && !utmSource.isBlank()) {
            String key = utmSource.trim().toLowerCase(Locale.ROOT);
            String known = CAMPAIGN_SOURCES.get(key);
            return known != null ? known : fromHost(key, cap(utmSource.trim()));
        }
        if (referrerHost == null || referrerHost.isBlank()) {
            return DIRECT;
        }
        String host = referrerHost.toLowerCase(Locale.ROOT).replaceFirst("^www\\.", "");
        return fromHost(host, cap(host));
    }

    private static String fromHost(String host, String fallback) {
        for (var site : SITES.entrySet()) {
            if (host.contains(site.getKey())) {
                return site.getValue();
            }
        }
        return fallback;
    }

    private static String cap(String value) {
        return value.length() > 40 ? value.substring(0, 40) : value;
    }
}
