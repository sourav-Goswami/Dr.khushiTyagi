package com.mittimoney.auth.web;

import com.mittimoney.user.web.UserRequests;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.Map;

public final class AuthRequests {

    private AuthRequests() {
    }

    public record Register(
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank String password,
            @NotBlank @Size(max = 120) String fullName,
            @Pattern(regexp = UserRequests.PHONE_PATTERN, message = "Enter a valid phone number") String phone,
            @Size(max = 80) Map<String, Object> answers,
            @Pattern(regexp = "^(en|hi)$") String locale) {
    }

    public record Login(@NotBlank @Email String email, @NotBlank String password) {
    }
}
