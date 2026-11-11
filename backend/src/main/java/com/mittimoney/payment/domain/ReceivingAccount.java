package com.mittimoney.payment.domain;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * The bank account investors transfer subscription money to (Admin → Receiving account).
 *
 * @param accountName   the name the account is held in, exactly as the bank has it (transfers are checked against it)
 * @param accountNumber 9 to 18 digits
 * @param ifsc          the branch's IFSC: four letters, a zero, six letters or digits
 * @param bankName      e.g. "DCB Bank"
 * @param branch        e.g. "Indirapuram, Ghaziabad"
 */
public record ReceivingAccount(
        @NotBlank @Size(max = 120) String accountName,
        @NotBlank @Pattern(regexp = "^[0-9]{9,18}$", message = "9 to 18 digits") String accountNumber,
        @NotBlank @Pattern(regexp = "^[A-Z]{4}0[A-Z0-9]{6}$", message = "Enter a valid IFSC, e.g. DCBL0000459") String ifsc,
        @NotBlank @Size(max = 80) String bankName,
        @NotBlank @Size(max = 80) String branch) {

    public ReceivingAccount {
        accountName = trim(accountName);
        accountNumber = accountNumber == null ? null : accountNumber.replaceAll("\\s", "");
        ifsc = ifsc == null ? null : ifsc.trim().toUpperCase();
        bankName = trim(bankName);
        branch = trim(branch);
    }

    /** "DCB Bank ····9999", for the audit trail. */
    public String summary() {
        String digits = accountNumber == null ? "" : accountNumber;
        return "%s ····%s (%s)".formatted(bankName, digits.substring(Math.max(0, digits.length() - 4)), ifsc);
    }

    private static String trim(String value) {
        return value == null ? null : value.trim().replaceAll("\\s+", " ");
    }
}
