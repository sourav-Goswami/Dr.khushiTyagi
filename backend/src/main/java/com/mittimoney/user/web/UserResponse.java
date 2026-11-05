package com.mittimoney.user.web;

import com.mittimoney.user.domain.Role;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserStatus;

import java.time.Instant;
import java.util.UUID;

public record UserResponse(UUID id, String email, String fullName, String phone, Role role, UserStatus status,
                           Instant createdAt, Instant lastLoginAt) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getEmail(), user.getFullName(), user.getPhone(), user.getRole(),
                user.getStatus(), user.getCreatedAt(), user.getLastLoginAt());
    }
}
