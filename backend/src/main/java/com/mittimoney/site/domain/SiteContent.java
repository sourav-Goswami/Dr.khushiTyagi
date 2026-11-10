package com.mittimoney.site.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

/**
 * Everything the public site shows that the business may need to change without a release: the brand artwork,
 * company and contact details, the hero, the footer tagline, social links, the story timeline, the FAQ, which
 * landing sections show and in what order, and every other landing text ({@code copy}). Admins edit it from the
 * console; customer-facing text carries an English and a Hindi version (Hindi falls back to English when blank).
 *
 * <p>{@code copy} overrides the web app's built-in wording, section by section ({@code copy.how.titleStrong =
 * {en, hi}}); anything not overridden keeps the built-in text. Its shape is checked by {@code SiteCopyValidator}.
 *
 * <p>{@code seo} is how the site appears in search results and link previews; blank fields fall back to the hero.
 *
 * <p>{@code theme} is the platform's colours: a {@code #rrggbb} value per colour token ({@code brass}, {@code ink},
 * …) that differs from the web app's built-in palette. Empty means the built-in palette.
 *
 * <p>{@code footer} is the footer's columns, small print and legal links; absent means the built-in footer.
 */
public record SiteContent(@NotNull @Valid Brand brand,
                          @NotNull @Valid Company company,
                          @NotNull @Valid Hero hero,
                          @NotNull @Valid Text footerTagline,
                          @NotNull @Valid Social social,
                          @NotNull @Size(max = 12) List<@NotNull @Valid Milestone> story,
                          @NotNull @Size(max = 30) List<@NotNull @Valid Faq> faq,
                          @NotNull @Size(max = 20) List<@NotNull @Valid Section> layout,
                          @NotNull Map<String, Object> copy,
                          @Size(max = 40) Map<@Pattern(regexp = "^[a-z][a-z-]{1,24}$") String,
                                  @NotNull @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "Use a colour like #b08d57") String> theme,
                          @Valid Seo seo,
                          @Valid Footer footer) {

    /** Content saved before themes or search settings existed has none: the built-ins. */
    public SiteContent {
        theme = theme == null ? Map.of() : theme;
        seo = seo == null ? Seo.EMPTY : seo;
    }

    private static final String URL = "^$|^https://\\S{3,300}$";

    /** A PDF uploaded from the console for the footer (served from {@code /api/media/site/}). */
    public static final String DOCUMENT = "^/api/media/site/[0-9a-f-]{36}\\.pdf$";

    /** An image: an https link, or a file uploaded from the console (served from {@code /api/media/site/}). */
    public static final String ASSET = "^https://\\S{3,600}$|^/api/media/site/[0-9a-f-]{36}\\.(png|jpg|webp)$";
    private static final String OPTIONAL_ASSET = "^$|" + ASSET;

    /**
     * Brand artwork; a blank image keeps the built-in artwork. {@code wordmark} is the large word across the
     * bottom of the footer.
     */
    public record Brand(@Pattern(regexp = OPTIONAL_ASSET, message = "Upload an image or use an https:// link") String logoUrl,
                        @Pattern(regexp = OPTIONAL_ASSET, message = "Upload an image or use an https:// link") String logoLightUrl,
                        @Pattern(regexp = OPTIONAL_ASSET, message = "Upload an image or use an https:// link") String stackedUrl,
                        @Pattern(regexp = OPTIONAL_ASSET, message = "Upload an image or use an https:// link") String stackedLightUrl,
                        @Pattern(regexp = OPTIONAL_ASSET, message = "Upload an image or use an https:// link") String markUrl,
                        @Pattern(regexp = OPTIONAL_ASSET, message = "Upload an image or use an https:// link") String faviconUrl,
                        @NotBlank @Size(max = 40) String wordmark) {
    }

    /** One landing-page section, in display order. */
    public record Section(@NotBlank @Pattern(regexp = "^[a-zA-Z]{2,30}$") String id, boolean visible) {
    }

    /** A piece of copy in both site languages. */
    public record Text(@NotBlank @Size(max = 2000) String en, @Size(max = 2000) String hi) {
    }

    /** {@code whatsapp} is digits only with the country code, e.g. 919218467500. */
    public record Company(@NotBlank @Size(max = 120) String name,
                          @NotBlank @Email @Size(max = 160) String email,
                          @NotBlank @Pattern(regexp = "^\\+?[0-9 ]{8,20}$", message = "Enter a valid phone number") String phone,
                          @Pattern(regexp = "^$|^[0-9]{8,15}$", message = "Digits only, with country code") String whatsapp,
                          @NotNull @Valid Text address,
                          @Pattern(regexp = URL, message = "Use an https:// link") String mapUrl) {
    }

    /**
     * The first screen. {@code subtitle} may wrap one phrase in {@code **double asterisks**} to highlight it.
     */
    public record Hero(@NotNull @Valid Text badgeLabel,
                       @NotNull @Valid Text badge,
                       @NotNull @Valid Text taglineLead,
                       @NotNull @Valid Text taglineAccent,
                       @NotNull @Valid Text subtitle,
                       @NotBlank @Pattern(regexp = ASSET, message = "Upload an image or use an https:// link") String imageUrl) {
    }

    public record Social(@Pattern(regexp = URL, message = "Use an https:// link") String instagram,
                         @Pattern(regexp = URL, message = "Use an https:// link") String linkedin,
                         @Pattern(regexp = URL, message = "Use an https:// link") String youtube,
                         @Pattern(regexp = URL, message = "Use an https:// link") String x,
                         @Pattern(regexp = URL, message = "Use an https:// link") String facebook) {
    }

    /**
     * Search results and link previews. {@code siteName} follows every page title; a blank {@code title} or
     * {@code description} uses the hero's, and a blank {@code shareImageUrl} the hero image. The verification codes
     * are the {@code content} of Google Search Console's and Bing Webmaster Tools' meta-tag check.
     */
    public record Seo(@Size(max = 40) String siteName,
                      @Valid OptionalText title,
                      @Valid OptionalText description,
                      @Pattern(regexp = OPTIONAL_ASSET, message = "Upload an image or use an https:// link") String shareImageUrl,
                      @Pattern(regexp = "^[A-Za-z0-9_-]{0,100}$", message = "Paste only the code from the content=\"…\" part") String googleVerification,
                      @Pattern(regexp = "^[A-Za-z0-9_-]{0,100}$", message = "Paste only the code from the content=\"…\" part") String bingVerification) {

        public static final Seo EMPTY = new Seo("", null, null, "", "", "");
    }

    /**
     * The footer. {@code smallPrint} is the line at the bottom left; {@code {year}} and {@code {company}} in it become
     * the current year and the company name. {@code columns} are the link columns beside the logo, {@code legal} the
     * links at the bottom right. {@code contactTitle} heads the contact column, shown when {@code showContact}.
     */
    public record Footer(@NotNull @Valid Text smallPrint,
                         @NotNull @Valid Text contactTitle,
                         Boolean showContact,
                         @NotNull @Size(max = 4) List<@NotNull @Valid Column> columns,
                         @NotNull @Size(max = 12) List<@NotNull @Valid FooterLink> legal) {

        public Footer {
            showContact = !Boolean.FALSE.equals(showContact);
        }
    }

    public record Column(@NotBlank @Pattern(regexp = "^[a-zA-Z0-9_-]{1,40}$") String id,
                         @NotNull @Valid Text title,
                         @NotNull @Size(max = 12) List<@NotNull @Valid FooterLink> links) {
    }

    /** What a footer link does when clicked. */
    public enum LinkKind {
        /** Goes to a page or section of this site ({@code href} like {@code /properties} or {@code /#faq}). */
        PAGE,
        /** Opens another website, or starts an email or call ({@code href}). */
        URL,
        /** Opens {@code body} in a window over the page. */
        TEXT,
        /** Opens an uploaded PDF ({@code fileUrl}). */
        FILE,
        /** Shows the label only. */
        NONE
    }

    /**
     * One footer link. Which fields matter depends on {@code kind}; {@code updated} is an optional "last updated"
     * note shown with a text or document, and {@code hidden} keeps a link without showing it.
     */
    public record FooterLink(@NotBlank @Pattern(regexp = "^[a-zA-Z0-9_-]{1,40}$") String id,
                             @NotNull @Valid Text label,
                             @NotNull LinkKind kind,
                             @Size(max = 300) String href,
                             @Valid LongText body,
                             @Pattern(regexp = "^$|" + DOCUMENT, message = "Upload a PDF") String fileUrl,
                             @Size(max = 160) String fileName,
                             @Size(max = 40) String updated,
                             Boolean hidden) {

        public FooterLink {
            hidden = Boolean.TRUE.equals(hidden);
        }

        private static final java.util.regex.Pattern PAGE = java.util.regex.Pattern.compile("^/(?!/)\\S{0,299}$");
        private static final java.util.regex.Pattern WEB = java.util.regex.Pattern.compile("^(https://\\S{3,295}|mailto:\\S{3,295}|tel:\\+?[0-9 ]{6,20})$");

        @JsonIgnore
        @AssertTrue(message = "Finish this link: a page, a web address, some text or a PDF, depending on what it opens")
        public boolean isComplete() {
            return switch (kind) {
                case PAGE -> href != null && PAGE.matcher(href.trim()).matches();
                case URL -> href != null && WEB.matcher(href.trim()).matches();
                case TEXT -> body != null && body.en() != null && !body.en().isBlank();
                case FILE -> fileUrl != null && !fileUrl.isBlank();
                case NONE -> true;
                case null -> true;
            };
        }
    }

    /** Long text in both languages, such as a privacy policy. */
    public record LongText(@Size(max = 30000) String en, @Size(max = 30000) String hi) {
    }

    /** Copy that may be left blank in both languages. */
    public record OptionalText(@Size(max = 300) String en, @Size(max = 300) String hi) {
    }

    public record Milestone(@NotBlank @Size(max = 12) String year, @NotNull @Valid Text title, @NotNull @Valid Text body) {
    }

    public record Faq(@NotNull @Valid Text q, @NotNull @Valid Text a) {
    }
}
