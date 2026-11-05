package com.mittimoney.onboarding.domain;

import com.mittimoney.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * The few things we ask every investor before they can invest. Existing means onboarding is complete.
 * The mobile number is kept on the user account.
 */
@Getter
@Entity
@Table(name = "investor_profiles")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class InvestorProfile extends BaseEntity {

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "residence_status", nullable = false)
    private ResidenceStatus residenceStatus;

    @Column(name = "indian_state")
    private String indianState;

    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "preferred_cities", nullable = false)
    private List<String> preferredCities = new ArrayList<>();

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "previous_investments", nullable = false)
    private List<String> previousInvestments = new ArrayList<>();

    /** What "Others" means to the investor, when they picked it. */
    @Column(name = "previous_investments_other")
    private String previousInvestmentsOther;

    @Enumerated(EnumType.STRING)
    @Column(name = "investment_budget")
    private InvestmentBudget investmentBudget;

    @Column(name = "completed_at", nullable = false)
    private Instant completedAt;

    public InvestorProfile(UUID userId, Answers answers, Instant at) {
        this.userId = userId;
        this.completedAt = at;
        apply(answers);
    }

    public void apply(Answers answers) {
        this.residenceStatus = answers.residenceStatus();
        this.indianState = answers.residenceStatus() == ResidenceStatus.INDIAN ? answers.indianState() : null;
        this.dateOfBirth = answers.dateOfBirth();
        this.preferredCities = new ArrayList<>(answers.preferredCities());
        this.previousInvestments = new ArrayList<>(answers.previousInvestments());
        this.previousInvestmentsOther = answers.previousInvestments().contains(OnboardingOptions.OTHER_INVESTMENT)
                ? answers.previousInvestmentsOther().strip() : null;
        this.investmentBudget = answers.investmentBudget();
    }

    public record Answers(ResidenceStatus residenceStatus, String indianState, LocalDate dateOfBirth,
                          List<String> preferredCities, List<String> previousInvestments,
                          String previousInvestmentsOther, InvestmentBudget investmentBudget) {
    }
}
