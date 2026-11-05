package com.mittimoney.onboarding.web;

import com.mittimoney.onboarding.domain.InvestmentBudget;
import com.mittimoney.onboarding.domain.InvestorProfile;
import com.mittimoney.onboarding.domain.ResidenceStatus;
import com.mittimoney.user.domain.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class OnboardingResponses {

    private OnboardingResponses() {
    }

    /** The investor's own answers; {@code completed} is false (and the rest empty) until they finish onboarding. */
    public record Profile(boolean completed, String mobile, ResidenceStatus residenceStatus, String indianState,
                          LocalDate dateOfBirth, List<String> preferredCities, List<String> previousInvestments,
                          String previousInvestmentsOther, InvestmentBudget investmentBudget, Instant completedAt) {

        static Profile of(User user, InvestorProfile p) {
            String mobile = user.getPhone();
            return p == null
                    ? new Profile(false, mobile, null, null, null, List.of(), List.of(), null, null, null)
                    : new Profile(true, mobile, p.getResidenceStatus(), p.getIndianState(), p.getDateOfBirth(),
                    p.getPreferredCities(), p.getPreviousInvestments(), p.getPreviousInvestmentsOther(),
                    p.getInvestmentBudget(), p.getCompletedAt());
        }
    }

    /** A row in the investment desk's investor list. */
    public record InvestorRow(UUID userId, String fullName, String email, String phone, Instant joinedAt,
                              boolean onboarded, ResidenceStatus residenceStatus, String indianState,
                              List<String> preferredCities, List<String> previousInvestments,
                              String previousInvestmentsOther, InvestmentBudget investmentBudget, Instant onboardedAt,
                              BigDecimal invested) {

        static InvestorRow of(User u, InvestorProfile p, BigDecimal invested) {
            return new InvestorRow(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getCreatedAt(), p != null,
                    p == null ? null : p.getResidenceStatus(), p == null ? null : p.getIndianState(),
                    p == null ? List.of() : p.getPreferredCities(), p == null ? List.of() : p.getPreviousInvestments(),
                    p == null ? null : p.getPreviousInvestmentsOther(), p == null ? null : p.getInvestmentBudget(), p == null ? null : p.getCompletedAt(), invested);
        }
    }
}
