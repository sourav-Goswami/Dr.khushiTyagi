package com.mittimoney.user.domain;

/**
 * Platform roles, from most to least privileged.
 * <ul>
 *   <li>ADMIN — seeded at startup; manages staff accounts and sees everything</li>
 *   <li>MANAGER — created by an admin; runs offerings, approvals, investor follow-up, withdrawals and exits</li>
 *   <li>INVESTOR — self-registers; invests, holds and trades units</li>
 * </ul>
 */
public enum Role {
    ADMIN, MANAGER, INVESTOR;

    public String authority() {
        return "ROLE_" + name();
    }
}
