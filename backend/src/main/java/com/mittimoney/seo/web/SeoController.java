package com.mittimoney.seo.web;

import com.mittimoney.seo.SeoProperties;
import com.mittimoney.seo.application.IndexNowNotifier;
import com.mittimoney.seo.application.SeoMarkup;
import com.mittimoney.seo.application.SeoPage;
import com.mittimoney.seo.application.SeoService;
import com.mittimoney.site.application.SiteContentService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * Search and link-preview markup. nginx includes {@code /head/<page path>} and {@code /body/<page path>} in every
 * HTML page it serves (server-side includes in {@code index.html}), and serves robots.txt and sitemap.xml from here.
 * The Hindi version of a page is asked for with {@code ?lang=hi}, as on the site.
 */
@RestController
@RequiredArgsConstructor
public class SeoController {

    private static final String HEAD = "/api/public/seo/head";
    private static final String BODY = "/api/public/seo/body";
    private static final MediaType HTML = new MediaType("text", "html", StandardCharsets.UTF_8);

    private final SeoService seoService;
    private final SeoMarkup markup;
    private final SiteContentService siteContentService;
    private final SeoProperties properties;
    private final IndexNowNotifier indexNow;

    @GetMapping(HEAD + "/**")
    public ResponseEntity<String> head(HttpServletRequest request, @RequestParam(required = false) String lang) {
        String base = base();
        SeoPage page = seoService.page(pagePath(request, HEAD), "hi".equals(lang), base);
        return html(markup.head(page, siteContentService.current(), base));
    }

    @GetMapping(BODY + "/**")
    public ResponseEntity<String> body(HttpServletRequest request, @RequestParam(required = false) String lang) {
        String base = base();
        return html(markup.body(seoService.page(pagePath(request, BODY), "hi".equals(lang), base), base));
    }

    @GetMapping(value = "/api/public/seo/robots.txt", produces = "text/plain;charset=UTF-8")
    public ResponseEntity<String> robots() {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic()).body(markup.robots(base()));
    }

    @GetMapping(value = "/api/public/seo/sitemap.xml", produces = "application/xml;charset=UTF-8")
    public ResponseEntity<String> sitemap() {
        String base = base();
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic())
                .body(markup.sitemap(seoService.sitemap(base), base));
    }

    /** IndexNow's proof that we own the site: nginx serves it at {@code /<key>.txt}. */
    @GetMapping(value = "/api/public/seo/indexnow/{key}.txt", produces = "text/plain;charset=UTF-8")
    public ResponseEntity<String> indexNowKey(@PathVariable String key) {
        return key.equals(indexNow.key()) ? ResponseEntity.ok(key) : ResponseEntity.notFound().build();
    }

    private static ResponseEntity<String> html(String body) {
        return ResponseEntity.ok().contentType(HTML).cacheControl(CacheControl.noCache()).body(body);
    }

    /** The page the markup is for: whatever follows the endpoint in the address. */
    private static String pagePath(HttpServletRequest request, String prefix) {
        String uri = request.getRequestURI();
        String rest = uri.length() > prefix.length() ? uri.substring(prefix.length()) : "/";
        return URLDecoder.decode(rest, StandardCharsets.UTF_8);
    }

    /** The site's address: the configured one, else the one this request came in on (nginx passes the original host). */
    private String base() {
        String configured = properties.publicUrl();
        if (configured != null && !configured.isBlank()) {
            return configured.trim().replaceAll("/+$", "");
        }
        return ServletUriComponentsBuilder.fromCurrentContextPath().build().toUriString().replaceAll("/+$", "");
    }
}
