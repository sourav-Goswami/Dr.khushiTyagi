package com.mittimoney.seo;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * {@code publicUrl} is the site's address as search engines should know it (e.g. https://www.mittimoney.com). Blank
 * means the address each request came in on.
 */
@ConfigurationProperties("app.seo")
public record SeoProperties(String publicUrl) {
}
