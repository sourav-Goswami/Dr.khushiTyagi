package com.mittimoney.festival.web;

import com.mittimoney.festival.application.FestivalService;
import com.mittimoney.festival.domain.FestivalSettings;
import com.mittimoney.shared.security.AuthenticatedUser;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

/** Which festival looks the site shows (public), and the admin's switch board (Admin → Festivals). */
@RestController
@RequiredArgsConstructor
public class FestivalController {

    private final FestivalService service;

    @GetMapping("/api/public/festivals")
    public ResponseEntity<FestivalSettings> settings() {
        return ResponseEntity.ok().cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic()).body(service.current());
    }

    /** The same, uncached, so the admin sees a save straight away. */
    @GetMapping("/api/admin/festivals")
    public FestivalSettings adminSettings() {
        return service.current();
    }

    @PutMapping("/api/admin/festivals")
    public FestivalSettings save(@AuthenticationPrincipal AuthenticatedUser admin, @Valid @RequestBody FestivalSettings settings) {
        return service.save(admin, settings);
    }
}
