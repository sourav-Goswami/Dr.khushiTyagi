package com.mittimoney.seo.application;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.regex.Pattern;

/** Turns admin-entered copy into the plain, short text search results and link previews show. */
final class SeoText {

    private static final Pattern LINK = Pattern.compile("\\[([^\\]\\n]+)]\\([^)\\s]+\\)");
    private static final Pattern BOLD = Pattern.compile("\\*\\*(?=\\S)([^\\n]+?)(?<=\\S)\\*\\*");
    private static final Pattern GOLD = Pattern.compile("==(?=\\S)([^\\n]+?)(?<=\\S)==");
    private static final Pattern STAR = Pattern.compile("(?<![\\p{L}\\p{N}*])\\*(?=[^\\s*])([^\\n*]+?)(?<=\\S)\\*(?![\\p{L}\\p{N}*])");
    private static final Pattern ITALIC = Pattern.compile("(?<![\\p{L}\\p{N}_])_(?=\\S)([^\\n_]+?)(?<=\\S)_(?![\\p{L}\\p{N}_])");
    private static final Pattern BULLET = Pattern.compile("(?m)^\\s*[-•]\\s+");
    private static final Pattern SPACE = Pattern.compile("\\s+");

    private SeoText() {
    }

    /** The text without the formatting marks admins can type (see the web app's lib/rich.tsx), on one line. */
    static String plain(String text) {
        if (text == null) {
            return "";
        }
        String out = LINK.matcher(text).replaceAll("$1");
        out = BOLD.matcher(out).replaceAll("$1");
        out = GOLD.matcher(out).replaceAll("$1");
        out = STAR.matcher(out).replaceAll("$1");
        out = ITALIC.matcher(out).replaceAll("$1");
        out = BULLET.matcher(out).replaceAll("");
        return SPACE.matcher(out).replaceAll(" ").trim();
    }

    /** At most {@code max} characters, cut at a word with an ellipsis. */
    static String clip(String text, int max) {
        if (text.length() <= max) {
            return text;
        }
        int cut = text.lastIndexOf(' ', max - 1);
        return text.substring(0, cut > max / 2 ? cut : max - 1).replaceAll("[\\s,.;:—-]+$", "") + "…";
    }

    static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value.trim();
            }
        }
        return "";
    }

    /** {@code ₹5 L}, {@code ₹12.2 Cr} — the site's short rupee format ({@code लाख} / {@code करोड़} in Hindi). */
    static String rupees(BigDecimal value, boolean hindi) {
        BigDecimal abs = value.abs();
        if (abs.compareTo(BigDecimal.valueOf(10_000_000)) >= 0) {
            return "₹" + trim(abs.divide(BigDecimal.valueOf(10_000_000), 2, RoundingMode.HALF_UP)) + (hindi ? " करोड़" : " Cr");
        }
        if (abs.compareTo(BigDecimal.valueOf(100_000)) >= 0) {
            return "₹" + trim(abs.divide(BigDecimal.valueOf(100_000), 2, RoundingMode.HALF_UP)) + (hindi ? " लाख" : " L");
        }
        return "₹" + NumberFormat.getIntegerInstance(Locale.forLanguageTag("en-IN")).format(abs);
    }

    static String percent(BigDecimal value) {
        return trim(value.setScale(2, RoundingMode.HALF_UP)) + "%";
    }

    private static String trim(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }
}
