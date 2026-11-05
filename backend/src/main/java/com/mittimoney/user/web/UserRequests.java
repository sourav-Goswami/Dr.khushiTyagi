package com.mittimoney.user.web;

import com.mittimoney.user.domain.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Request bodies for the user module. */
public final class UserRequests {

    public static final String PHONE_PATTERN = "^\\+?[0-9 ]{10,15}$";

    private UserRequests() {
    }

    public record UpdateProfile(
            @NotBlank @Size(max = 120) String fullName,
            @Pattern(regexp = PHONE_PATTERN, message = "Enter a valid phone number") String phone) {
    }

    public record ChangePassword(@NotBlank String currentPassword, @NotBlank String newPassword) {
    }

    public record CreateManager(
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank String password,
            @NotBlank @Size(max = 120) String fullName,
            @Pattern(regexp = PHONE_PATTERN, message = "Enter a valid phone number") String phone) {
    }

    public record ChangeStatus(@NotNull UserStatus status) {
    }
}
