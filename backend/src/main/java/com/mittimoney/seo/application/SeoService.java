package com.mittimoney.seo.application;

import com.mittimoney.form.application.FormService;
import com.mittimoney.form.domain.FormContent;
import com.mittimoney.property.application.PropertyCatalogService;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyImage;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.PropertyType;
import com.mittimoney.site.application.SiteContentService;
import com.mittimoney.site.domain.SiteContent;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Stream;

import static com.mittimoney.seo.application.SeoText.clip;
import static com.mittimoney.seo.application.SeoText.firstNonBlank;
import static com.mittimoney.seo.application.SeoText.plain;

/**
 * Decides how each public page appears in search results and link previews — title, description, image, whether
 * it may be indexed, and its schema.org description — from the published site content and the live offerings.
 * Both languages are covered: the Hindi version of a page is the same address with {@code ?lang=hi}.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SeoService {

    private static final int TITLE_MAX = 70;
    private static final int DESCRIPTION_MAX = 160;
    private static final Sort SHOWCASE_ORDER = Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("createdAt"));
    private static final List<String> PRIVATE = List.of("/app", "/manage", "/admin", "/account");

    private final SiteContentService siteContentService;
    private final PropertyCatalogService catalogService;
    private final FormService formService;

    /** The page at {@code path} ({@code /properties/aangan-vatika}); {@code base} is the site's absolute address. */
    public SeoPage page(String path, boolean hindi, String base) {
        SiteContent site = siteContentService.current();
        String clean = normalize(path);
        if (clean.equals("/")) {
            return described(home(site, hindi, base), site, base, siteUpdated());
        }
        if (clean.equals("/properties")) {
            return described(catalogue(site, hindi, base), site, base, siteUpdated());
        }
        if (clean.startsWith("/properties/") && clean.indexOf('/', 12) < 0) {
            return catalogService.findPublicBySlug(clean.substring(12))
                    .map(p -> described(offering(site, p, hindi, base), site, base, p.getUpdatedAt()))
                    .orElseGet(() -> notFound(site, clean, hindi));
        }
        if (clean.equals("/login") || clean.equals("/signup")) {
            String title = clean.equals("/login") ? (hindi ? "साइन इन करें" : "Sign in") : (hindi ? "खाता बनाएँ" : "Create your account");
            return simple(site, clean, hindi, title, SeoPage.NOINDEX_FOLLOW);
        }
        if (clean.startsWith("/f/") && clean.indexOf('/', 3) < 0) {
            return formService.published(clean.substring(3))
                    .map(form -> sharedForm(site, clean, hindi, form))
                    .orElseGet(() -> notFound(site, clean, hindi));
        }
        if (PRIVATE.stream().anyMatch(p -> clean.equals(p) || clean.startsWith(p + "/"))) {
            return simple(site, clean, hindi, null, SeoPage.NOINDEX);
        }
        return notFound(site, clean, hindi);
    }

    /** Every public page, for the sitemap. */
    public List<SitemapEntry> sitemap(String base) {
        List<Property> offerings = offerings();
        Instant latest = Stream.concat(offerings.stream().map(Property::getUpdatedAt), Stream.of(siteContentService.updatedAt()))
                .filter(Objects::nonNull).max(Comparable::compareTo).orElse(null);
        List<SitemapEntry> entries = new ArrayList<>();
        SiteContent site = siteContentService.current();
        entries.add(new SitemapEntry("/", latest, Stream.of(absolute(base, heroImage(site))).filter(Objects::nonNull).toList()));
        entries.add(new SitemapEntry("/properties", latest, List.of()));
        for (Property p : offerings) {
            entries.add(new SitemapEntry("/properties/" + p.getSlug(), p.getUpdatedAt(),
                    p.getImages().stream().map(PropertyImage::getUrl).map(url -> absolute(base, url)).toList()));
        }
        return entries;
    }

    public record SitemapEntry(String path, java.time.Instant lastModified, List<String> images) {
    }

    // ------------------------------------------------------------------ pages

    private SeoPage home(SiteContent site, boolean hindi, String base) {
        SiteContent.Hero hero = site.hero();
        String tagline = plain(pick(hero.taglineLead(), hindi) + " " + pick(hero.taglineAccent(), hindi));
        String title = firstNonBlank(pick(site.seo().title(), hindi),
                siteName(site) + " · " + (hindi ? "दिल्ली NCR में फ्रैक्शनल रियल एस्टेट निवेश" : "Fractional Real Estate Investment in Delhi NCR"));
        String description = firstNonBlank(pick(site.seo().description(), hindi), plain(pick(hero.subtitle(), hindi)));
        List<Property> offerings = offerings();

        List<Map<String, Object>> data = new ArrayList<>();
        data.add(organization(site, base));
        data.add(website(site, base));
        if (faqVisible(site) && !site.faq().isEmpty()) {
            data.add(Map.of("@context", "https://schema.org", "@type", "FAQPage", "mainEntity", site.faq().stream()
                    .map(f -> Map.of("@type", "Question", "name", plain(pick(f.q(), hindi)),
                            "acceptedAnswer", Map.of("@type", "Answer", "text", plain(pick(f.a(), hindi)))))
                    .toList()));
        }
        // Crawlers that don't run JavaScript (and Bing, which often doesn't) read the same story the page tells.
        List<String> body = new ArrayList<>();
        body.add(plain(pick(hero.subtitle(), hindi)));
        if (faqVisible(site)) {
            site.faq().forEach(f -> body.add(plain(pick(f.q(), hindi)) + " " + plain(pick(f.a(), hindi))));
        }
        body.add(contactLine(site, hindi));
        return new SeoPage("/", hindi, clip(title, TITLE_MAX), clip(description, DESCRIPTION_MAX), SeoPage.INDEX, "website",
                absolute(base, shareImage(site)), tagline, data, tagline, body.stream().filter(s -> !s.isBlank()).toList(),
                offeringLinks(offerings, hindi));
    }

    private SeoPage catalogue(SiteContent site, boolean hindi, String base) {
        List<Property> offerings = offerings();
        List<String> cities = offerings.stream().map(p -> hindi ? firstNonBlank(p.hindi().city(), p.getCity()) : p.getCity())
                .distinct().limit(4).toList();
        String heading = hindi ? "हर प्रॉपर्टी। एक-एक रजिस्ट्री।" : "Every asset. One deed at a time.";
        String lead = hindi
                ? "पेंटहाउस, ग्रेड-A ऑफ़िस, हेरिटेज बंगले और ज़मीन — हर एक अपने ऑडिटेड SPV में, हर एक यूनिट में बँटी जिसके आप मालिक बन सकते हैं।"
                : "Penthouses, Grade-A offices, heritage bungalows and land — each held in its own audited SPV, each split into units you can own.";
        String where = cities.isEmpty() ? "" : hindi
                ? offerings.size() + " प्रॉपर्टी — " + String.join(", ", cities) + "। "
                : offerings.size() + " offerings in " + String.join(", ", cities) + ". ";
        String where2 = cities.isEmpty() ? (hindi ? "दिल्ली NCR" : "Delhi NCR") : String.join(", ", cities.subList(0, Math.min(2, cities.size())));
        String title = (hindi ? where2 + " में प्रॉपर्टी में निवेश करें" : "Invest in Property in " + where2) + " · " + siteName(site);
        if (title.length() > TITLE_MAX) {
            title = (hindi ? "निवेश के लिए प्रॉपर्टी" : "Property offerings") + " · " + siteName(site);
        }

        List<Map<String, Object>> data = new ArrayList<>();
        List<Map<String, Object>> items = new ArrayList<>();
        for (int i = 0; i < offerings.size(); i++) {
            Property p = offerings.get(i);
            items.add(Map.of("@type", "ListItem", "position", i + 1, "name", name(p, hindi), "url", url(base, "/properties/" + p.getSlug(), hindi)));
        }
        data.add(Map.of("@context", "https://schema.org", "@type", "ItemList", "name", heading, "itemListElement", items));
        data.add(breadcrumbs(site, base, hindi, List.of(new SeoPage.Link(hindi ? "प्रॉपर्टी" : "Offerings", "/properties"))));
        String image = offerings.stream().map(Property::coverImageUrl).filter(Objects::nonNull).findFirst().orElse(shareImage(site));
        return new SeoPage("/properties", hindi, clip(title, TITLE_MAX), clip(where + lead, DESCRIPTION_MAX), SeoPage.INDEX, "website",
                absolute(base, image), heading, data, heading, List.of(lead), offeringLinks(offerings, hindi));
    }

    private SeoPage offering(SiteContent site, Property p, boolean hindi, String base) {
        String name = name(p, hindi);
        String locality = hindi ? firstNonBlank(p.hindi().locality(), p.getLocality()) : p.getLocality();
        String city = hindi ? firstNonBlank(p.hindi().city(), p.getCity()) : p.getCity();
        String place = Stream.of(locality, city).filter(s -> s != null && !s.isBlank()).distinct().reduce((a, b) -> a + ", " + b).orElse("");
        String tagline = plain(hindi ? firstNonBlank(p.hindi().tagline(), p.getTagline()) : p.getTagline());
        String text = plain(hindi ? firstNonBlank(p.hindi().description(), p.getDescription()) : p.getDescription());

        List<String> facts = new ArrayList<>();
        if (p.getPromisedReturn() != null) {
            facts.add(SeoText.percent(p.getPromisedReturn()) + (hindi ? " सालाना गारंटीड रिटर्न" : " guaranteed annual return"));
        }
        facts.add((hindi ? "" : "from ") + SeoText.rupees(p.minInvestment(), hindi) + (hindi ? " से निवेश" : ""));
        facts.add(statusLabel(p.getStatus(), hindi));
        String summary = firstNonBlank(tagline, text);
        boolean devanagari = summary.codePoints().anyMatch(c -> Character.UnicodeBlock.of(c) == Character.UnicodeBlock.DEVANAGARI);
        String description = (summary.isEmpty() ? "" : clip(summary, 90).replaceAll("[.।]+$", "") + (devanagari ? "। " : ". "))
                + String.join(" · ", facts);

        String from = SeoText.rupees(p.minInvestment(), hindi);
        String title = Stream.of(
                        name + (city == null || city.isBlank() ? "" : ", " + city) + " — " + (hindi ? from + " से निवेश करें" : "Invest from " + from),
                        name + (place.isEmpty() ? "" : " — " + place),
                        name)
                .map(t -> t + " · " + siteName(site))
                .filter(t -> t.length() <= TITLE_MAX).findFirst().orElse(name + " · " + siteName(site));
        List<String> images = p.getImages().stream().map(PropertyImage::getUrl).map(u -> absolute(base, u)).toList();

        Map<String, Object> listing = new LinkedHashMap<>();
        listing.put("@context", "https://schema.org");
        listing.put("@type", "RealEstateListing");
        listing.put("name", name);
        listing.put("description", clip(firstNonBlank(text, tagline, description), 500));
        listing.put("url", url(base, "/properties/" + p.getSlug(), hindi));
        listing.put("inLanguage", hindi ? "hi-IN" : "en-IN");
        if (!images.isEmpty()) {
            listing.put("image", images);
        }
        if (p.getCreatedAt() != null) {
            listing.put("datePosted", p.getCreatedAt().toString());
        }
        Map<String, Object> address = new LinkedHashMap<>();
        address.put("@type", "PostalAddress");
        putIfPresent(address, "streetAddress", locality);
        putIfPresent(address, "addressLocality", city);
        putIfPresent(address, "addressRegion", hindi ? firstNonBlank(p.hindi().state(), p.getState()) : p.getState());
        address.put("addressCountry", "IN");
        listing.put("contentLocation", Map.of("@type", "Place", "name", name, "address", address));
        listing.put("offers", Map.of("@type", "Offer", "price", p.minInvestment().stripTrailingZeros().toPlainString(),
                "priceCurrency", "INR", "availability", availability(p.getStatus()),
                "url", url(base, "/properties/" + p.getSlug(), hindi), "seller", Map.of("@id", base + "/#organization")));

        List<Map<String, Object>> data = new ArrayList<>();
        data.add(listing);
        data.add(breadcrumbs(site, base, hindi, List.of(new SeoPage.Link(hindi ? "प्रॉपर्टी" : "Offerings", "/properties"),
                new SeoPage.Link(name, "/properties/" + p.getSlug()))));

        List<String> body = new ArrayList<>();
        body.add(String.join(" · ", Stream.concat(Stream.of(place, typeLabel(p.getType(), hindi)), facts.stream())
                .filter(s -> s != null && !s.isBlank()).toList()));
        if (!text.isEmpty()) {
            body.add(clip(text, 1200));
        }
        (hindi && !p.hindi().highlights().isEmpty() ? p.hindi().highlights() : p.getHighlights()).stream()
                .map(SeoText::plain).filter(s -> !s.isBlank()).forEach(h -> body.add("• " + h));
        return new SeoPage("/properties/" + p.getSlug(), hindi, clip(title, TITLE_MAX), clip(description, DESCRIPTION_MAX), SeoPage.INDEX,
                "website", images.isEmpty() ? absolute(base, shareImage(site)) : images.getFirst(), name, data, name, body,
                List.of(new SeoPage.Link(hindi ? "सभी प्रॉपर्टी" : "All offerings", "/properties")));
    }

    private SeoPage simple(SiteContent site, String path, boolean hindi, String title, String robots) {
        String full = title == null ? siteName(site) : title + " · " + siteName(site);
        return new SeoPage(path, hindi, full, "", robots, "website", null, null, List.of(), title == null ? siteName(site) : title,
                List.of(), List.of(new SeoPage.Link(siteName(site), "/")));
    }

    /** A form shared by link: its own title and description in link previews, but kept out of search results. */
    private SeoPage sharedForm(SiteContent site, String path, boolean hindi, FormService.Form form) {
        FormContent content = form.content();
        String title = pick(content.title(), hindi);
        String description = clip(pick(content.description(), hindi), DESCRIPTION_MAX);
        SeoPage page = simple(site, path, hindi, title, SeoPage.NOINDEX_FOLLOW);
        return new SeoPage(page.path(), hindi, page.title(), description, page.robots(), page.type(), page.image(), page.imageAlt(),
                page.structuredData(), page.heading(), page.body(), page.links());
    }

    private static String pick(FormContent.Text text, boolean hindi) {
        if (text == null) {
            return "";
        }
        return hindi && text.hi() != null && !text.hi().isBlank() ? text.hi().trim() : text.english();
    }

    private SeoPage notFound(SiteContent site, String path, boolean hindi) {
        return simple(site, path, hindi, hindi ? "पेज नहीं मिला" : "Page not found", SeoPage.NOINDEX_FOLLOW);
    }

    /**
     * Adds what every indexable page shares: the organisation behind it and a WebPage describing the page itself, so
     * search engines tie each result to the brand.
     */
    private SeoPage described(SeoPage page, SiteContent site, String base, Instant modified) {
        if (!page.indexable()) {
            return page;
        }
        List<Map<String, Object>> data = new ArrayList<>(page.structuredData());
        if (data.stream().noneMatch(d -> "Organization".equals(d.get("@type")))) {
            data.add(organization(site, base));
        }
        String url = url(base, page.path(), page.hindi());
        Map<String, Object> webPage = new LinkedHashMap<>();
        webPage.put("@context", "https://schema.org");
        webPage.put("@type", page.path().equals("/properties") ? "CollectionPage" : "WebPage");
        webPage.put("@id", url + "#webpage");
        webPage.put("url", url);
        webPage.put("name", page.title());
        putIfPresent(webPage, "description", page.description());
        webPage.put("inLanguage", page.hindi() ? "hi-IN" : "en-IN");
        webPage.put("isPartOf", Map.of("@id", base + "/#website"));
        webPage.put("publisher", Map.of("@id", base + "/#organization"));
        if (page.image() != null) {
            webPage.put("primaryImageOfPage", Map.of("@type", "ImageObject", "url", page.image()));
        }
        if (modified != null) {
            webPage.put("dateModified", modified.toString());
        }
        data.add(webPage);
        return new SeoPage(page.path(), page.hindi(), page.title(), page.description(), page.robots(), page.type(), page.image(),
                page.imageAlt(), data, page.heading(), page.body(), page.links());
    }

    private Instant siteUpdated() {
        return siteContentService.updatedAt();
    }

    private static String contactLine(SiteContent site, boolean hindi) {
        SiteContent.Company c = site.company();
        String address = plain(hindi ? firstNonBlank(c.address().hi(), c.address().en()) : c.address().en());
        return Stream.of(c.name(), address, c.phone(), c.email()).filter(s -> s != null && !s.isBlank()).reduce((a, b) -> a + " · " + b).orElse("");
    }

    // ------------------------------------------------------------------ schema.org

    private Map<String, Object> organization(SiteContent site, String base) {
        SiteContent.Company company = site.company();
        Map<String, Object> org = new LinkedHashMap<>();
        org.put("@context", "https://schema.org");
        org.put("@type", "Organization");
        org.put("@id", base + "/#organization");
        org.put("name", siteName(site));
        org.put("legalName", company.name());
        org.put("url", base + "/");
        org.put("logo", absolute(base, firstNonBlank(site.brand().logoUrl(), "/brand/logo.png")));
        org.put("email", company.email());
        org.put("telephone", company.phone());
        org.put("areaServed", Map.of("@type", "Place", "name", "Delhi NCR, India"));
        org.put("contactPoint", Map.of("@type", "ContactPoint", "contactType", "customer service", "telephone", company.phone(),
                "email", company.email(), "areaServed", "IN", "availableLanguage", List.of("English", "Hindi")));
        String address = plain(company.address().en());
        if (!address.isEmpty()) {
            org.put("address", Map.of("@type", "PostalAddress", "streetAddress", address, "addressCountry", "IN"));
        }
        SiteContent.Social social = site.social();
        List<String> profiles = Stream.of(social.instagram(), social.linkedin(), social.youtube(), social.x(), social.facebook())
                .filter(s -> s != null && !s.isBlank()).toList();
        if (!profiles.isEmpty()) {
            org.put("sameAs", profiles);
        }
        return org;
    }

    private Map<String, Object> website(SiteContent site, String base) {
        return Map.of("@context", "https://schema.org", "@type", "WebSite", "@id", base + "/#website", "name", siteName(site),
                "url", base + "/", "inLanguage", List.of("en-IN", "hi-IN"), "publisher", Map.of("@id", base + "/#organization"));
    }

    private Map<String, Object> breadcrumbs(SiteContent site, String base, boolean hindi, List<SeoPage.Link> trail) {
        List<Map<String, Object>> items = new ArrayList<>();
        items.add(Map.of("@type", "ListItem", "position", 1, "name", siteName(site), "item", url(base, "/", hindi)));
        for (int i = 0; i < trail.size(); i++) {
            items.add(Map.of("@type", "ListItem", "position", i + 2, "name", trail.get(i).label(), "item", url(base, trail.get(i).path(), hindi)));
        }
        return Map.of("@context", "https://schema.org", "@type", "BreadcrumbList", "itemListElement", items);
    }

    private static String availability(PropertyStatus status) {
        return switch (status) {
            case OPEN -> "https://schema.org/InStock";
            case COMING_SOON -> "https://schema.org/PreOrder";
            default -> "https://schema.org/SoldOut";
        };
    }

    // ------------------------------------------------------------------ helpers

    private List<Property> offerings() {
        return catalogService.browsePublic(null, null, null, null, PageRequest.of(0, 200, SHOWCASE_ORDER)).getContent();
    }

    private List<SeoPage.Link> offeringLinks(List<Property> offerings, boolean hindi) {
        return offerings.stream().map(p -> new SeoPage.Link(name(p, hindi) + " — " + (hindi ? firstNonBlank(p.hindi().city(), p.getCity()) : p.getCity()),
                "/properties/" + p.getSlug())).toList();
    }

    private static String name(Property p, boolean hindi) {
        return hindi ? firstNonBlank(p.hindi().name(), p.getName()) : p.getName();
    }

    public static String siteName(SiteContent site) {
        return firstNonBlank(site.seo().siteName(), "MittiMoney");
    }

    private static String shareImage(SiteContent site) {
        return firstNonBlank(site.seo().shareImageUrl(), heroImage(site));
    }

    private static String heroImage(SiteContent site) {
        return site.hero().imageUrl();
    }

    private static boolean faqVisible(SiteContent site) {
        return site.layout().stream().filter(s -> s.id().equals("faq")).findFirst().map(SiteContent.Section::visible).orElse(true);
    }

    private static String pick(SiteContent.Text text, boolean hindi) {
        return text == null ? "" : hindi ? firstNonBlank(text.hi(), text.en()) : firstNonBlank(text.en());
    }

    private static String pick(SiteContent.OptionalText text, boolean hindi) {
        return text == null ? "" : hindi ? firstNonBlank(text.hi(), text.en()) : firstNonBlank(text.en());
    }

    private static void putIfPresent(Map<String, Object> map, String key, String value) {
        if (value != null && !value.isBlank()) {
            map.put(key, value);
        }
    }

    private static String statusLabel(PropertyStatus status, boolean hindi) {
        return switch (status) {
            case OPEN -> hindi ? "निवेश खुला है" : "Subscribing now";
            case COMING_SOON -> hindi ? "जल्द आ रहा है" : "Coming soon";
            case FULLY_FUNDED -> hindi ? "पूरी तरह फंडेड" : "Fully funded";
            case EXITED -> hindi ? "बिक चुका" : "Exited";
            default -> "";
        };
    }

    private static String typeLabel(PropertyType type, boolean hindi) {
        if (type == null) {
            return "";
        }
        if (hindi) {
            return switch (type) {
                case APARTMENT -> "अपार्टमेंट";
                case VILLA -> "विला";
                case PENTHOUSE -> "पेंटहाउस";
                case FARMHOUSE -> "फ़ार्महाउस";
                case BUNGALOW -> "बंगला";
                case COMMERCIAL -> "कमर्शियल";
                case LAND -> "ज़मीन";
            };
        }
        String name = type.name().toLowerCase();
        return Character.toUpperCase(name.charAt(0)) + name.substring(1);
    }

    /** The address of a page in a language: Hindi adds {@code ?lang=hi}. */
    public static String url(String base, String path, boolean hindi) {
        return base + path + (hindi ? "?lang=hi" : "");
    }

    static String absolute(String base, String url) {
        if (url == null || url.isBlank()) {
            return null;
        }
        return url.startsWith("http://") || url.startsWith("https://") ? url : base + (url.startsWith("/") ? url : "/" + url);
    }

    static String normalize(String path) {
        String clean = path == null || path.isBlank() ? "/" : path.trim();
        int query = clean.indexOf('?');
        if (query >= 0) {
            clean = clean.substring(0, query);
        }
        clean = clean.replaceAll("/{2,}", "/");
        if (!clean.startsWith("/")) {
            clean = "/" + clean;
        }
        return clean.length() > 1 && clean.endsWith("/") ? clean.substring(0, clean.length() - 1) : clean;
    }
}
