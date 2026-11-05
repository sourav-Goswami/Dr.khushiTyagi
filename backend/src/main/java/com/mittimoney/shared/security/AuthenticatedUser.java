package com.mittimoney.shared.security;

import com.mittimoney.user.domain.Role;

import java.util.UUID;

/** The principal carried in the security context for every authenticated request. */
public record AuthenticatedUser(UUID id, String email, Role role) {

    public boolean isStaff() {
        return role == Role.ADMIN || role == Role.MANAGER;
    }
}
