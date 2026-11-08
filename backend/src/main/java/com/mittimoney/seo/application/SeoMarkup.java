package com.mittimoney.seo.application;

import com.mittimoney.seo.web.ShareImageController;
import com.mittimoney.site.domain.SiteContent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.json.JsonMapper;

import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Writes a {@link SeoPage} out as the tags the web app's {@code index.html} carries (nginx stitches them in on every
 * page load; the app swaps them as visitors move between pages), and the site's robots.txt and sitemap. Every value
 * is escaped: titles and descriptions come from admin-entered copy.
 */
@Component
@RequiredArgsConstructor
public class SeoMarkup {

    private static final DateTimeFormatter DAY = DateTimeFormatter.ISO_LOCAL_DATE.withZone(ZoneOffset.UTC);

    private final JsonMapper jsonMapper;

    /** The {@code <head>} tags. Each carries {@code data-seo} so the app can replace them on navigation. */
    public String head(SeoPage page, SiteContent site, String base) {
        StringBuilder out = new StringBuilder();
        String url = SeoService.url(base, page.path(), page.hindi());
        out.append("<title data-seo>").append(text(page.title())).append("</title>\n");
        meta(out, "name", "robots", page.robots());
        if (!page.description().isEmpty()) {
            meta(out, "name", "description", page.description());
        }
        if (page.indexable()) {
            out.append("<link data-seo rel=\"canonical\" href=\"").append(attr(url)).append("\">\n");
            alternate(out, "en-IN", SeoService.url(base, page.path(), false));
            alternate(out, "hi-IN", SeoService.url(base, page.path(), true));
            alternate(out, "x-default", SeoService.url(base, page.path(), false));
        }
        meta(out, "property", "og:site_name", SeoService.siteName(site));
        meta(out, "property", "og:type", page.type());
        meta(out, "property", "og:title", page.title());
        if (!page.description().isEmpty()) {
            meta(out, "property", "og:description", page.description());
        }
        meta(out, "property", "og:url", url);
        meta(out, "property", "og:locale", page.hindi() ? "hi_IN" : "en_IN");
        meta(out, "property", "og:locale:alternate", page.hindi() ? "en_IN" : "hi_IN");
        meta(out, "name", "twitter:card", page.image() == null ? "summary" : "summary_large_image");
        meta(out, "name", "twitter:title", page.title());
        if (!page.description().isEmpty()) {
            meta(out, "name", "twitter:description", page.description());
        }
        if (page.image() != null) {
            String share = shareImage(page.image(), base);
            meta(out, "property", "og:image", share);
            if (!share.equals(page.image())) {
                meta(out, "property", "og:image:type", "image/jpeg");
                meta(out, "property", "og:image:width", String.valueOf(ShareImageController.WIDTH));
                meta(out, "property", "og:image:height", String.valueOf(ShareImageController.HEIGHT));
            }
            meta(out, "property", "og:image:alt", page.imageAlt());
            meta(out, "name", "twitter:image", share);
            // The first image is usually the largest thing on screen: fetch it before the app asks for it.
            out.append("<link data-seo rel=\"preload\" as=\"image\" fetchpriority=\"high\" href=\"").append(attr(page.image())).append("\">\n");
        }
        SiteContent.Seo seo = site.seo();
        if (seo.googleVerification() != null && !seo.googleVerification().isBlank()) {
            meta(out, "name", "google-site-verification", seo.googleVerification());
        }
        if (seo.bingVerification() != null && !seo.bingVerification().isBlank()) {
            meta(out, "name", "msvalidate.01", seo.bingVerification());
        }
        for (var data : page.structuredData()) {
            // "<" can't appear raw inside a script element, or text could close it early.
            out.append("<script data-seo type=\"application/ld+json\">")
                    .append(jsonMapper.writeValueAsString(data).replace("<", "\\u003c"))
                    .append("</script>\n");
        }
        return out.toString();
    }

    /**
     * What a crawler that doesn't run JavaScript sees: the page's headline, its text and links onward. Browsers
     * ignore it ({@code noscript}), so it never shows to visitors.
     */
    public String body(SeoPage page, String base) {
        StringBuilder out = new StringBuilder("<noscript><main style=\"max-width:760px;margin:48px auto;padding:0 20px;font-family:system-ui,sans-serif;line-height:1.6\">");
        out.append("<h1>").append(text(page.heading())).append("</h1>");
        for (String paragraph : page.body()) {
            out.append("<p>").append(text(paragraph)).append("</p>");
        }
        if (!page.links().isEmpty()) {
            out.append("<ul>");
            for (SeoPage.Link link : page.links()) {
                out.append("<li><a href=\"").append(attr(SeoService.url(base, link.path(), page.hindi()))).append("\">")
                        .append(text(link.label())).append("</a></li>");
            }
            out.append("</ul>");
        }
        out.append("<p><a href=\"").append(attr(SeoService.url(base, "/", page.hindi()))).append("\">")
                .append(page.hindi() ? "होम" : "Home").append("</a> · <a href=\"")
                .append(attr(SeoService.url(base, "/properties", page.hindi()))).append("\">")
                .append(page.hindi() ? "प्रॉपर्टी" : "Offerings").append("</a></p></main></noscript>");
        return out.toString();
    }

    /**
     * Search engines render the app, which loads its text from {@code /api/public/}: that must stay crawlable, or
     * pages render empty ("This offering isn't listed") in search results. The rest of the API stays out.
     */
    public String robots(String base) {
        return """
                User-agent: *
                Allow: /
                Allow: /api/media/
                Allow: /api/public/
                Disallow: /api/
                Disallow: /app
                Disallow: /manage
                Disallow: /admin
                Disallow: /account

                Sitemap: %s/sitemap.xml
                """.formatted(base);
    }

    /** Every public page in both languages, each pointing at its other-language twin, with its photos. */
    public String sitemap(List<SeoService.SitemapEntry> entries, String base) {
        StringBuilder out = new StringBuilder("""
                <?xml version="1.0" encoding="UTF-8"?>
                <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" \
                xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
                """);
        for (SeoService.SitemapEntry entry : entries) {
            for (boolean hindi : new boolean[] {false, true}) {
                out.append("  <url>\n    <loc>").append(text(SeoService.url(base, entry.path(), hindi))).append("</loc>\n");
                if (entry.lastModified() != null) {
                    out.append("    <lastmod>").append(DAY.format(entry.lastModified())).append("</lastmod>\n");
                }
                out.append("    <xhtml:link rel=\"alternate\" hreflang=\"en-IN\" href=\"").append(attr(SeoService.url(base, entry.path(), false))).append("\"/>\n");
                out.append("    <xhtml:link rel=\"alternate\" hreflang=\"hi-IN\" href=\"").append(attr(SeoService.url(base, entry.path(), true))).append("\"/>\n");
                out.append("    <xhtml:link rel=\"alternate\" hreflang=\"x-default\" href=\"").append(attr(SeoService.url(base, entry.path(), false))).append("\"/>\n");
                if (!hindi) {
                    for (String image : entry.images()) {
                        out.append("    <image:image><image:loc>").append(text(image)).append("</image:loc></image:image>\n");
                    }
                }
                out.append("  </url>\n");
            }
        }
        return out.append("</urlset>\n").toString();
    }

    /** Our own uploads are shown in previews through their 1200×630 JPEG copy; other links as they are. */
    static String shareImage(String image, String base) {
        String media = base + "/api/media/";
        if (image.startsWith(media + "properties/") || image.startsWith(media + "site/")) {
            return media + "share/" + image.substring(media.length()) + ".jpg";
        }
        if (image.startsWith("https://images.unsplash.com/")) {
            // Unsplash crops on request.
            String path = image.contains("?") ? image.substring(0, image.indexOf('?')) : image;
            return path + "?w=1200&h=630&fit=crop&fm=jpg&q=80";
        }
        return image;
    }

    private static void meta(StringBuilder out, String kind, String key, String value) {
        if (value == null || value.isBlank()) {
            return;
        }
        out.append("<meta data-seo ").append(kind).append("=\"").append(key).append("\" content=\"").append(attr(value)).append("\">\n");
    }

    private static void alternate(StringBuilder out, String lang, String href) {
        out.append("<link data-seo rel=\"alternate\" hreflang=\"").append(lang).append("\" href=\"").append(attr(href)).append("\">\n");
    }

    private static String text(String value) {
        return value == null ? "" : value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    private static String attr(String value) {
        return text(value).replace("\"", "&quot;").replace("'", "&#39;");
    }
}
