package com.mittimoney.investment.application;

import com.mittimoney.investment.domain.Investment;
import com.mittimoney.investment.domain.InvestmentRepository;
import com.mittimoney.investment.domain.InvestmentStatus;
import com.mittimoney.investment.domain.PaymentMethod;
import com.mittimoney.earnings.application.InvestorBalance;
import com.mittimoney.onboarding.application.OnboardingService;
import com.mittimoney.payment.application.PaymentGateway;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.ForbiddenException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.util.Money;
import com.mittimoney.shared.util.ReferenceGenerator;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.Collection;
import java.util.UUID;

/**
 * Primary-market subscriptions. Every operation that touches unit counters first takes a row lock on the
 * property, giving a single, consistent lock order (property → holding) across the codebase.
 */
@Service
@RequiredArgsConstructor
public class InvestmentService {

    private final InvestmentRepository investmentRepository;
    private final PropertyRepository propertyRepository;
    private final HoldingLedger holdingLedger;
    private final OnboardingService onboardingService;
    private final InvestorBalance investorBalance;
    private final PaymentGateway paymentGateway;
    private final ReferenceGenerator referenceGenerator;
    private final InvestmentProperties properties;
    private final AuditService auditService;
    private final Clock clock;

    @Transactional
    public Subscription subscribe(AuthenticatedUser investor, UUID propertyId, int units, PaymentMethod method) {
        onboardingService.requireCompleted(investor.id());
        if (method == PaymentMethod.BALANCE) {
            investorBalance.lock(investor.id());
        }
        Property property = lockProperty(propertyId);
        property.reserve(units);
        BigDecimal amount = Money.times(property.getUnitPrice(), units);

        if (method == PaymentMethod.RAZORPAY) {
            requireOnlinePaymentAllowed(amount);
        }
        if (method == PaymentMethod.BALANCE && amount.compareTo(investorBalance.of(investor.id()).available()) > 0) {
            throw new BusinessRuleException("INSUFFICIENT_BALANCE", "That is more than your balance");
        }
        Investment investment = investmentRepository.save(new Investment(referenceGenerator.next("INV"), investor.id(),
                propertyId, units, property.getUnitPrice(), amount, method, clock.instant().plus(properties.reservationTtl())));

        PaymentGateway.GatewayOrder order = null;
        if (method == PaymentMethod.RAZORPAY) {
            order = paymentGateway.createOrder(investment.getReference(), amount);
            investment.attachGatewayOrder(order.orderId());
        }
        if (method == PaymentMethod.BALANCE) {
            // Reinvesting matured money: nothing to reconcile, so the units are allotted straight away.
            Instant now = clock.instant();
            investment.submitPaymentReference("BALANCE", now);
            allot(investment, property, null, now);
        }
        auditService.record(investor, method == PaymentMethod.BALANCE ? "INVESTMENT_REINVESTED" : "INVESTMENT_CREATED",
                "Investment", investment.getId(), "%s · %d units · ₹%s".formatted(property.getName(), units, amount.toPlainString()));
        return new Subscription(investment, property, order);
    }

    @Transactional
    public Investment submitPaymentReference(AuthenticatedUser investor, UUID investmentId, String reference) {
        Investment investment = owned(investor, investmentId);
        if (investment.getPaymentMethod() != PaymentMethod.BANK_TRANSFER) {
            throw new BusinessRuleException("WRONG_PAYMENT_METHOD", "This subscription is paid online");
        }
        investment.submitPaymentReference(reference.trim(), clock.instant());
        return investment;
    }

    /** Verifies a Razorpay checkout and, if genuine, allots the units immediately. */
    @Transactional
    public Investment confirmGatewayPayment(AuthenticatedUser investor, UUID investmentId, String orderId,
                                            String paymentId, String signature) {
        Investment investment = owned(investor, investmentId);
        if (investment.getGatewayOrderId() == null || !investment.getGatewayOrderId().equals(orderId)
                || !paymentGateway.verifyPayment(orderId, paymentId, signature)) {
            throw new BusinessRuleException("PAYMENT_VERIFICATION_FAILED", "We could not verify this payment");
        }
        Property property = lockProperty(investment.getPropertyId());
        Instant now = clock.instant();
        investment.recordGatewayPayment(paymentId, now);
        allot(investment, property, null, now);
        auditService.record(investor, "INVESTMENT_PAID_ONLINE", "Investment", investmentId, paymentId);
        return investment;
    }

    @Transactional
    public Investment cancel(AuthenticatedUser investor, UUID investmentId) {
        Investment investment = owned(investor, investmentId);
        Property property = lockProperty(investment.getPropertyId());
        investment.cancel(clock.instant());
        property.releaseReservation(investment.getUnits());
        return investment;
    }

    @Transactional
    public Investment confirm(AuthenticatedUser manager, UUID investmentId) {
        Investment investment = get(investmentId);
        Property property = lockProperty(investment.getPropertyId());
        allot(investment, property, manager.id(), clock.instant());
        auditService.record(manager, "INVESTMENT_CONFIRMED", "Investment", investmentId, investment.getReference());
        return investment;
    }

    @Transactional
    public Investment reject(AuthenticatedUser manager, UUID investmentId, String reason) {
        Investment investment = get(investmentId);
        Property property = lockProperty(investment.getPropertyId());
        investment.reject(manager.id(), reason, clock.instant());
        property.releaseReservation(investment.getUnits());
        auditService.record(manager, "INVESTMENT_REJECTED", "Investment", investmentId, reason);
        return investment;
    }

    /** Releases units held by subscriptions that were never paid. */
    @Transactional
    public int expireStaleReservations() {
        Instant now = clock.instant();
        var stale = investmentRepository.findByStatusAndExpiresAtBefore(InvestmentStatus.PENDING_PAYMENT, now);
        for (Investment investment : stale) {
            Property property = lockProperty(investment.getPropertyId());
            investment.expire(now);
            property.releaseReservation(investment.getUnits());
            auditService.record(null, "INVESTMENT_EXPIRED", "Investment", investment.getId(), investment.getReference());
        }
        return stale.size();
    }

    @Transactional(readOnly = true)
    public Investment get(UUID id) {
        return investmentRepository.findById(id).orElseThrow(() -> new NotFoundException("Investment"));
    }

    @Transactional(readOnly = true)
    public Investment getOwned(AuthenticatedUser investor, UUID id) {
        return owned(investor, id);
    }

    @Transactional(readOnly = true)
    public Page<Investment> mine(AuthenticatedUser investor, Pageable pageable) {
        return investmentRepository.findByInvestorId(investor.id(), pageable);
    }

    @Transactional(readOnly = true)
    public Page<Investment> byStatus(Collection<InvestmentStatus> statuses, Pageable pageable) {
        return investmentRepository.findByStatusIn(statuses, pageable);
    }

    private void allot(Investment investment, Property property, UUID decidedBy, Instant at) {
        investment.confirm(decidedBy, at);
        property.allotReserved(investment.getUnits(), at);
        holdingLedger.credit(investment.getInvestorId(), property, investment.getUnits(), investment.getAmount(), at);
    }

    private void requireOnlinePaymentAllowed(BigDecimal amount) {
        if (!paymentGateway.isEnabled()) {
            throw new BusinessRuleException("ONLINE_PAYMENT_UNAVAILABLE", "Online payment is not available. Please use bank transfer.");
        }
        if (amount.compareTo(paymentGateway.maxAmount()) > 0) {
            throw new BusinessRuleException("ONLINE_LIMIT_EXCEEDED",
                    "Online payments are limited to ₹%s. Please use bank transfer.".formatted(paymentGateway.maxAmount().toPlainString()));
        }
    }

    private Investment owned(AuthenticatedUser investor, UUID id) {
        Investment investment = get(id);
        if (!investment.getInvestorId().equals(investor.id())) {
            throw new ForbiddenException("This subscription belongs to another investor");
        }
        return investment;
    }

    private Property lockProperty(UUID propertyId) {
        return propertyRepository.findByIdForUpdate(propertyId).orElseThrow(() -> new NotFoundException("Property"));
    }

    public record Subscription(Investment investment, Property property, PaymentGateway.GatewayOrder gatewayOrder) {
    }
}
