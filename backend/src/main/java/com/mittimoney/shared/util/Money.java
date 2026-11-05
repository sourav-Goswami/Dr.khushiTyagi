package com.mittimoney.shared.util;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Rupee arithmetic helpers. All persisted amounts use two decimals. */
public final class Money {

    public static final int SCALE = 2;
    public static final int RATE_SCALE = 6;

    private Money() {
    }

    public static BigDecimal rupees(BigDecimal value) {
        return value.setScale(SCALE, RoundingMode.HALF_EVEN);
    }

    public static BigDecimal times(BigDecimal value, long units) {
        return rupees(value.multiply(BigDecimal.valueOf(units)));
    }

    /** Divides an amount across units, truncating so the sum of shares never exceeds the pool. */
    public static BigDecimal perUnit(BigDecimal amount, long units) {
        return amount.divide(BigDecimal.valueOf(units), RATE_SCALE, RoundingMode.DOWN);
    }

    /** Pro-rata share of a per-unit rate, truncated to paise. */
    public static BigDecimal share(BigDecimal perUnitRate, long units) {
        return perUnitRate.multiply(BigDecimal.valueOf(units)).setScale(SCALE, RoundingMode.DOWN);
    }

    /** One day of a simple annual return: {@code principal × rate% ÷ 365}, truncated to paise (also used in SQL). */
    public static BigDecimal dailyReturn(BigDecimal principal, BigDecimal annualRatePercent) {
        return principal.multiply(annualRatePercent).divide(BigDecimal.valueOf(36_500), SCALE, RoundingMode.DOWN);
    }

    public static BigDecimal percent(BigDecimal part, BigDecimal whole) {
        if (whole == null || whole.signum() == 0) {
            return BigDecimal.ZERO.setScale(SCALE, RoundingMode.HALF_EVEN);
        }
        return part.multiply(BigDecimal.valueOf(100)).divide(whole, SCALE, RoundingMode.HALF_EVEN);
    }

    public static BigDecimal zero() {
        return BigDecimal.ZERO.setScale(SCALE, RoundingMode.HALF_EVEN);
    }
}
