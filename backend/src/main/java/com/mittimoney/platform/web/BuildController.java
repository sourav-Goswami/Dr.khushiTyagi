package com.mittimoney.platform.web;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Which build the API is running, stamped into its image at deploy time. Shown by the site's build badge. */
@RestController
public class BuildController {

    private final BuildInfo build;

    public BuildController(@Value("${BUILD_NUMBER:dev}") String number, @Value("${BUILD_SHA:dev}") String sha,
                           @Value("${BUILD_TIME:}") String time) {
        this.build = new BuildInfo(number, sha, time);
    }

    @GetMapping("/api/public/build")
    public BuildInfo build() {
        return build;
    }

    public record BuildInfo(String number, String sha, String time) {
    }
}
