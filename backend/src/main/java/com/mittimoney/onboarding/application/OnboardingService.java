package com.mittimoney.onboarding.application;

import com.mittimoney.onboarding.domain.InvestorProfile;
import com.mittimoney.onboarding.domain.InvestorProfileRepository;
import com.mittimoney.onboarding.domain.OnboardingOptions;
import com.mittimoney.onboarding.domain.ResidenceStatus;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.user.application.UserService;
import com.mittimoney.user.domain.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Investor onboarding: seven quick answers (mobile, residence, state, date of birth, cities of interest, past
 * investments, budget). Completing it is what unlocks investing — no documents, no review queue.
 */
@Service
@RequiredArgsConstructor
public class OnboardingService {

    private static final int MINIMUM_AGE = 18;

    private final InvestorProfileRepository profileRepository;
    private final UserService userService;
    private final Clock clock;

    @Transactional(readOnly = true)
    public Optional<InvestorProfile> profileOf(UUID userId) {
        return profileRepository.findByUserId(userId);
    }

    /** Guard used by money-moving flows. */
    @Transactional(readOnly = true)
    public void requireCompleted(UUID userId) {
        if (!profileRepository.existsByUserId(userId)) {
            throw new BusinessRuleException("ONBOARDING_REQUIRED", "Complete your investor profile before investing");
        }
    }

    /** Saves the answers (first time or an edit) and the mobile number, which lives on the account. */
    @Transactional
    public InvestorProfile complete(UUID userId, String mobile, InvestorProfile.Answers answers) {
        validate(answers);
        User user = userService.get(userId);
        userService.updateProfile(userId, user.getFullName(), mobile);
        return profileRepository.findByUserId(userId)
                .map(existing -> {
                    existing.apply(answers);
                    return existing;
                })
                .orElseGet(() -> profileRepository.save(new InvestorProfile(userId, answers, clock.instant())));
    }

    private void validate(InvestorProfile.Answers answers) {
        if (Period.between(answers.dateOfBirth(), LocalDate.now(clock)).getYears() < MINIMUM_AGE) {
            throw new BusinessRuleException("ONBOARDING_UNDERAGE", "Investors must be at least 18 years old");
        }
        if (answers.residenceStatus() == ResidenceStatus.INDIAN && !OnboardingOptions.INDIAN_STATES.contains(answers.indianState())) {
            throw invalid("Choose your state");
        }
        requireChoices(answers.preferredCities(), OnboardingOptions.CITIES, "Pick at least one city");
        requireChoices(answers.previousInvestments(), OnboardingOptions.PREVIOUS_INVESTMENTS, "Tell us where you have invested before");
        if (answers.previousInvestments().contains(OnboardingOptions.OTHER_INVESTMENT)
                && (answers.previousInvestmentsOther() == null || answers.previousInvestmentsOther().isBlank())) {
            throw invalid("Tell us where else you have invested");
        }
    }

    private static void requireChoices(List<String> chosen, List<String> allowed, String message) {
        if (chosen.isEmpty() || !allowed.containsAll(chosen)) {
            throw invalid(message);
        }
    }

    private static BusinessRuleException invalid(String message) {
        return new BusinessRuleException("INVALID_ONBOARDING_ANSWER", message);
    }
}
