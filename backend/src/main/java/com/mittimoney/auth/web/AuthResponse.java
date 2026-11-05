package com.mittimoney.auth.web;

import com.mittimoney.auth.application.AuthService;
import com.mittimoney.user.web.UserResponse;

/** The refresh token is never in the body — it travels only as an HttpOnly cookie. */
public record AuthResponse(String accessToken, long expiresIn, UserResponse user) {

    static AuthResponse from(AuthService.Session session) {
        return new AuthResponse(session.accessToken(), session.expiresInSeconds(), UserResponse.from(session.user()));
    }
}
