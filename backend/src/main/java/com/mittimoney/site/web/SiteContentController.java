package com.mittimoney.site.web;

import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.site.application.SiteContentService;
import com.mittimoney.site.domain.SiteContent;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class SiteContentController {

    private final SiteContentService service;

    @GetMapping("/api/public/site")
    public SiteContent content() {
        return service.current();
    }

    @PutMapping("/api/admin/site")
    public SiteContent save(@AuthenticationPrincipal AuthenticatedUser admin, @Valid @RequestBody SiteContent content) {
        return service.save(admin, content);
    }
}
