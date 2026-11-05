package com.mittimoney.earnings.domain;

import com.mittimoney.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

/** The bank account an investor's withdrawals are paid to. Asked for only when they first withdraw. */
@Getter
@Entity
@Table(name = "payout_accounts")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PayoutAccount extends BaseEntity {

    @Column(name = "user_id", nullable = false, unique = true)
    private UUID userId;

    @Column(name = "account_holder", nullable = false)
    private String accountHolder;

    @Column(name = "account_number", nullable = false)
    private String accountNumber;

    @Column(nullable = false)
    private String ifsc;

    public PayoutAccount(UUID userId, String accountHolder, String accountNumber, String ifsc) {
        this.userId = userId;
        update(accountHolder, accountNumber, ifsc);
    }

    public void update(String accountHolder, String accountNumber, String ifsc) {
        this.accountHolder = accountHolder;
        this.accountNumber = accountNumber;
        this.ifsc = ifsc;
    }

    public String maskedNumber() {
        return "•••• " + accountNumber.substring(Math.max(0, accountNumber.length() - 4));
    }
}
