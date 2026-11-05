package com.mittimoney.payment.application;

import java.math.BigDecimal;

/** Port for online payment providers. */
public interface PaymentGateway {

    boolean isEnabled();

    String publicKey();

    /** Largest single payment the gateway account accepts, in rupees. */
    BigDecimal maxAmount();

    GatewayOrder createOrder(String receipt, BigDecimal amountRupees);

    boolean verifyPayment(String orderId, String paymentId, String signature);

    record GatewayOrder(String orderId, long amountPaise, String currency) {
    }
}
