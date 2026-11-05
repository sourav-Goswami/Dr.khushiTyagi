package com.mittimoney.shared.security;

import jakarta.servlet.http.HttpServletRequest;

public final class ClientIp {

    private ClientIp() {
    }

    /** Remote address; {@code server.forward-headers-strategy} already resolves the proxy's X-Forwarded-For. */
    public static String of(HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
