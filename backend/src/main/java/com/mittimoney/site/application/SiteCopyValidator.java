package com.mittimoney.site.application;

import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.site.domain.SiteContent;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Checks the free-form parts of the site content: the landing layout and the {@code copy} overrides. Copy is a tree
 * of objects, lists and short strings (no other value types), small enough to serve on every page view.
 */
final class SiteCopyValidator {

    /**
     * Sections an admin can show, hide and reorder; the hero and footer are always first and last. "exchange" is
     * retired but stays accepted: saved layouts still list it, and the site simply ignores ids it doesn't render.
     */
    static final Set<String> SECTIONS = Set.of("marquee", "manifesto", "showcase", "how", "calculator", "exchange", "why",
            "story", "faq", "contact");

    private static final Pattern KEY = Pattern.compile("^[A-Za-z][A-Za-z0-9_]{0,39}$");
    private static final int MAX_DEPTH = 6;
    private static final int MAX_STRING = 4000;
    private static final int MAX_LIST = 40;
    private static final int MAX_NODES = 5000;

    private int nodes;

    private SiteCopyValidator() {
    }

    static void validate(SiteContent content) {
        Set<String> seen = new HashSet<>();
        for (SiteContent.Section section : content.layout()) {
            if (!SECTIONS.contains(section.id()) || !seen.add(section.id())) {
                throw invalid("Unknown or repeated landing section: " + section.id());
            }
        }
        new SiteCopyValidator().walk(content.copy(), 0, "copy");
    }

    private void walk(Object value, int depth, String path) {
        if (++nodes > MAX_NODES) {
            throw invalid("The landing copy is too large");
        }
        if (depth > MAX_DEPTH) {
            throw invalid("The landing copy is nested too deeply at " + path);
        }
        switch (value) {
            case null -> {
            }
            case String s when s.length() > MAX_STRING -> throw invalid(path + " is longer than " + MAX_STRING + " characters");
            case String s -> {
            }
            case Boolean b -> {
            }
            case Map<?, ?> map -> map.forEach((key, child) -> {
                if (!(key instanceof String name) || !KEY.matcher(name).matches()) {
                    throw invalid("Invalid key at " + path);
                }
                walk(child, depth + 1, path + "." + name);
            });
            case List<?> list -> {
                if (list.size() > MAX_LIST) {
                    throw invalid(path + " has more than " + MAX_LIST + " items");
                }
                for (int i = 0; i < list.size(); i++) {
                    walk(list.get(i), depth + 1, path + "[" + i + "]");
                }
            }
            default -> throw invalid("Unsupported value at " + path);
        }
    }

    private static BusinessRuleException invalid(String message) {
        return new BusinessRuleException("INVALID_SITE_CONTENT", message);
    }
}
