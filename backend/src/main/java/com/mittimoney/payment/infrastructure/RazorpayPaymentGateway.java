package com.mittimoney.payment.infrastructure;

import com.mittimoney.payment.application.PaymentGateway;
import com.mittimoney.shared.error.BusinessRuleException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;

/**
 * Razorpay Orders API + checkout signature verification
 * (signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)).
 */
@Slf4j
@Component
public class RazorpayPaymentGateway implements PaymentGateway {

    private static final String API_BASE = "https://api.razorpay.com/v1";

    private final RazorpayProperties properties;
    private final RestClient restClient;

    public RazorpayPaymentGateway(RazorpayProperties properties) {
        this.properties = properties;
        this.restClient = RestClient.builder()
                .baseUrl(API_BASE)
                .defaultHeaders(headers -> {
                    if (isEnabled()) {
                        headers.setBasicAuth(properties.keyId(), properties.keySecret());
                    }
                })
                .build();
    }

    @Override
    public boolean isEnabled() {
        return properties.enabled() && StringUtils.hasText(properties.keyId()) && StringUtils.hasText(properties.keySecret());
    }

    @Override
    public String publicKey() {
        return properties.keyId();
    }

    @Override
    public BigDecimal maxAmount() {
        return properties.maxAmount();
    }

    @Override
    public GatewayOrder createOrder(String receipt, BigDecimal amountRupees) {
        long paise = amountRupees.movePointRight(2).longValueExact();
        try {
            OrderResponse order = restClient.post()
                    .uri("/orders")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("amount", paise, "currency", "INR", "receipt", receipt))
                    .retrieve()
                    .body(OrderResponse.class);
            if (order == null || order.id() == null) {
                throw new BusinessRuleException("GATEWAY_ERROR", "Payment gateway did not return an order");
            }
            return new GatewayOrder(order.id(), order.amount(), order.currency());
        } catch (RestClientException ex) {
            log.warn("Razorpay order creation failed: {}", ex.getMessage());
            throw new BusinessRuleException("GATEWAY_ERROR", "Online payment is unavailable right now. Please use bank transfer.");
        }
    }

    @Override
    public boolean verifyPayment(String orderId, String paymentId, String signature) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(properties.keySecret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal((orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8));
            byte[] actual = HexFormat.of().parseHex(signature);
            return MessageDigest.isEqual(expected, actual);
        } catch (GeneralSecurityException | IllegalArgumentException ex) {
            return false;
        }
    }

    private record OrderResponse(String id, long amount, String currency) {
    }
}
