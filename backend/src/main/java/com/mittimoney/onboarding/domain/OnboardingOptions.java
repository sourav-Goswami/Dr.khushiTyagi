package com.mittimoney.onboarding.domain;

import java.util.List;

/** The fixed answer sets the onboarding questions offer (mirrored by the web app). */
public final class OnboardingOptions {

    public static final List<String> CITIES = List.of("Delhi", "Gurugram", "Noida", "Greater Noida", "Faridabad", "Ghaziabad");

    public static final List<String> PREVIOUS_INVESTMENTS = List.of("STOCKS", "MUTUAL_FUNDS", "GOLD", "REAL_ESTATE",
            "FIXED_DEPOSITS", "CRYPTO", "OTHER", "NONE");

    /** Picking this previous investment asks the investor to name it. */
    public static final String OTHER_INVESTMENT = "OTHER";

    public static final List<String> INDIAN_STATES = List.of("Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
            "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
            "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
            "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
            "Delhi (NCT)", "Jammu & Kashmir", "Ladakh", "Puducherry", "Chandigarh", "Andaman & Nicobar Islands");

    private OnboardingOptions() {
    }
}
