package com.mittimoney.festival.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Map;

/**
 * The admin's choices for festival looks. The catalogue of festivals (names, colours, animations, greetings and
 * suggested dates) lives in the web app; this holds only what the admin changed.
 *
 * @param enabled     festival looks at all
 * @param colours     whether a festival recolours the accents
 * @param effects     whether it adds decorations and animations
 * @param greeting    whether visitors see a greeting card
 * @param investorApp whether signed-in investors see it too (the public site always does; staff consoles never)
 * @param festivals   per festival id: switched off, and/or dates set for a year (a festival absent here uses its defaults)
 */
public record FestivalSettings(boolean enabled,
                               boolean colours,
                               boolean effects,
                               boolean greeting,
                               boolean investorApp,
                               @Size(max = 60) Map<@Pattern(regexp = "^[a-z][a-z-]{1,30}$") String, @NotNull @Valid Festival> festivals) {

    public FestivalSettings {
        festivals = festivals == null ? Map.of() : festivals;
    }

    /** {@code dates} by year ({@code "2027"}); a year absent here uses the web app's suggested dates. */
    public record Festival(boolean enabled,
                           @Size(max = 10) Map<@Pattern(regexp = "^20[2-9][0-9]$") String, @NotNull @Valid Window> dates) {

        public Festival {
            dates = dates == null ? Map.of() : dates;
        }
    }

    /** The days the look shows, both included (IST). */
    public record Window(@NotNull LocalDate start, @NotNull LocalDate end) {

        @JsonIgnore
        @AssertTrue(message = "The last day must be on or after the first, at most three weeks later")
        public boolean isOrdered() {
            return start == null || end == null || (!end.isBefore(start) && ChronoUnit.DAYS.between(start, end) <= 21);
        }
    }
}
