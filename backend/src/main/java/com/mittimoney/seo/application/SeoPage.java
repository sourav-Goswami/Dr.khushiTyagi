package com.mittimoney.seo.application;

import java.util.List;
import java.util.Map;

/**
 * How one page presents itself to search engines and link previews, in one language.
 *
 * @param path      the page's address without the language, e.g. {@code /properties/aangan-vatika}
 * @param hindi     whether this is the Hindi version ({@code ?lang=hi})
 * @param robots    the robots directive; pages that aren't for search carry {@code noindex}
 * @param image     absolute address of the preview image, or null
 * @param structuredData schema.org objects, emitted as JSON-LD
 * @param heading   the page's headline, for crawlers that don't run JavaScript
 * @param body      paragraphs under the headline
 * @param links     pages this one leads to (label → path)
 */
public record SeoPage(String path,
                      boolean hindi,
                      String title,
                      String description,
                      String robots,
                      String type,
                      String image,
                      String imageAlt,
                      List<Map<String, Object>> structuredData,
                      String heading,
                      List<String> body,
                      List<Link> links) {

    public static final String INDEX = "index, follow, max-image-preview:large, max-snippet:-1";
    public static final String NOINDEX_FOLLOW = "noindex, follow";
    public static final String NOINDEX = "noindex, nofollow";

    public boolean indexable() {
        return INDEX.equals(robots);
    }

    public record Link(String label, String path) {
    }
}
