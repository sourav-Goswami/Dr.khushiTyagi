package com.mittimoney.onboarding.web;

import com.mittimoney.onboarding.domain.InvestmentBudget;
import com.mittimoney.onboarding.domain.InvestorProfile;
import com.mittimoney.onboarding.domain.ResidenceStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public final class OnboardingRequests {

    private OnboardingRequests() {
    }

    /** {@code mobile} is the 10-digit Indian number without the +91 prefix. */
    public record Complete(
            @NotBlank @Pattern(regexp = "^[6-9][0-9]{9}$", message = "Enter a valid 10-digit mobile number") String mobile,
            @NotNull ResidenceStatus residenceStatus,
            @Size(max = 60) String indianState,
            @NotNull @Past LocalDate dateOfBirth,
            @NotEmpty @Size(max = 6) List<@NotBlank String> preferredCities,
            @NotEmpty @Size(max = 8) List<@NotBlank String> previousInvestments,
            @Size(max = 120) String previousInvestmentsOther,
            @NotNull InvestmentBudget investmentBudget) {

        public String formattedMobile() {
            return "+91 %s %s".formatted(mobile.substring(0, 5), mobile.substring(5));
        }

        public InvestorProfile.Answers toAnswers() {
            return new InvestorProfile.Answers(residenceStatus, indianState, dateOfBirth, List.copyOf(preferredCities),
                    List.copyOf(previousInvestments), previousInvestmentsOther, investmentBudget);
        }
    }
}
