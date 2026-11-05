package com.mittimoney.bootstrap;

import com.mittimoney.exchange.domain.Listing;
import com.mittimoney.exchange.domain.ListingRepository;
import com.mittimoney.investment.domain.Holding;
import com.mittimoney.investment.domain.HoldingRepository;
import com.mittimoney.investment.domain.Investment;
import com.mittimoney.investment.domain.InvestmentRepository;
import com.mittimoney.investment.domain.PaymentMethod;
import com.mittimoney.earnings.domain.PayoutAccount;
import com.mittimoney.earnings.domain.PayoutAccountRepository;
import com.mittimoney.onboarding.domain.InvestmentBudget;
import com.mittimoney.onboarding.domain.InvestorProfile;
import com.mittimoney.onboarding.domain.InvestorProfileRepository;
import com.mittimoney.onboarding.domain.ResidenceStatus;
import com.mittimoney.lead.domain.Lead;
import com.mittimoney.lead.domain.LeadRepository;
import com.mittimoney.lead.domain.LeadType;
import com.mittimoney.property.domain.Property;
import com.mittimoney.property.domain.PropertyRepository;
import com.mittimoney.property.domain.PropertyStatus;
import com.mittimoney.property.domain.Valuation;
import com.mittimoney.property.domain.ValuationRepository;
import com.mittimoney.shared.util.IndianTime;
import com.mittimoney.shared.util.Money;
import com.mittimoney.shared.util.ReferenceGenerator;
import com.mittimoney.shared.util.Slugs;
import com.mittimoney.user.application.UserService;
import com.mittimoney.user.domain.Role;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.security.SecureRandom;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;

/**
 * Seeds a realistic, internally consistent demo book on an empty database: offerings in every lifecycle
 * state, a cap table of co-investors, valuation history, live exchange listings,
 * and items waiting in every manager queue. Everything goes through domain methods so unit accounting
 * invariants hold; only timestamps are back-dated afterwards so charts have history.
 */
@Slf4j
@Order(2)
@Component
@RequiredArgsConstructor
public class DemoDataSeeder implements ApplicationRunner {

    private static final String[] CO_INVESTORS = {
            "Aarav Mehta", "Ishita Kapoor", "Vikram Sethi", "Naina Bhatia", "Rohan Malhotra", "Tara Khanna",
            "Kabir Anand", "Meera Oberoi", "Arjun Chawla", "Zoya Grover", "Dev Ahuja", "Riya Suri"};

    private final BootstrapProperties properties;
    private final UserService userService;
    private final UserRepository userRepository;
    private final InvestorProfileRepository investorProfileRepository;
    private final PayoutAccountRepository payoutAccountRepository;
    private final PropertyRepository propertyRepository;
    private final ValuationRepository valuationRepository;
    private final InvestmentRepository investmentRepository;
    private final HoldingRepository holdingRepository;
    private final ListingRepository listingRepository;
    private final LeadRepository leadRepository;
    private final ReferenceGenerator referenceGenerator;
    private final TransactionTemplate transactionTemplate;
    private final JdbcClient jdbc;
    private final EntityManager entityManager;
    private final Clock clock;

    private final Random random = new Random(42);
    private boolean maturedDemoTerm = true;

    @Override
    public void run(ApplicationArguments args) {
        if (!properties.seedDemoData() || propertyRepository.count() > 0) {
            return;
        }
        transactionTemplate.executeWithoutResult(status -> seed());
        log.info("Seeded demo catalogue, investors and history");
    }

    private void seed() {
        User admin = userRepository.findAll().stream().filter(u -> u.getRole() == Role.ADMIN).findFirst().orElse(null);
        UUID adminId = admin == null ? null : admin.getId();
        Instant now = clock.instant();

        User demoInvestor = null;
        if (StringUtils.hasText(properties.demoPassword())) {
            userService.create("manager@mittimoney.com", properties.demoPassword(), "Kavya Rao", "+91 98100 22334", Role.MANAGER);
            demoInvestor = userService.create("investor@mittimoney.com", properties.demoPassword(), "Ananya Sharma",
                    "+91 98110 55667", Role.INVESTOR);
            onboard(demoInvestor, now);
            payoutAccountRepository.save(new PayoutAccount(demoInvestor.getId(), demoInvestor.getFullName(), "50100234561510", "HDFC0001234"));
        }

        List<User> coInvestors = new ArrayList<>();
        for (int i = 0; i < CO_INVESTORS.length; i++) {
            String name = CO_INVESTORS[i];
            User user = userService.create(Slugs.of(name).replace('-', '.') + "@example.com", randomPassword(), name, null, Role.INVESTOR);
            onboard(user, now);
            coInvestors.add(user);
        }

        Map<String, Property> bySlug = new HashMap<>();
        for (DemoCatalog.Seed seed : DemoCatalog.seeds()) {
            Property property = createProperty(seed, adminId);
            allocate(property, seed, demoInvestor, coInvestors, now);
            if (property.getStatus() == PropertyStatus.FULLY_FUNDED) {
                seedValuations(property, adminId, now);
            }
            bySlug.put(property.getSlug(), property);
        }

        seedManagerQueues(bySlug, coInvestors, adminId, now);
        seedExchange(bySlug, coInvestors);
        seedLeads();
        entityManager.flush();
    }

    // ------------------------------------------------------------------ properties & ownership

    private Property createProperty(DemoCatalog.Seed seed, UUID adminId) {
        Property property = new Property(Slugs.of(seed.profile().name()), seed.profile(), seed.terms(), adminId);
        seed.images().forEach(url -> property.addImage(url, null));
        propertyRepository.save(property);
        property.changeStatus(seed.targetStatus() == PropertyStatus.COMING_SOON ? PropertyStatus.COMING_SOON : PropertyStatus.OPEN);
        return property;
    }

    /** Sells {@code soldPercent} of the units: the demo investor first, then co-investors in realistic tickets. */
    private void allocate(Property property, DemoCatalog.Seed seed, User demoInvestor, List<User> coInvestors, Instant now) {
        if (seed.soldPercent() == 0) {
            return;
        }
        int target = seed.soldPercent() == 100 ? property.getTotalUnits()
                : property.getTotalUnits() * seed.soldPercent() / 100;
        int minUnits = property.getMinUnits();
        // Fully funded offerings filled up 10–4 months ago (terms still running); open ones over the last 75 days.
        int daysBack = property.getStatus() == PropertyStatus.OPEN && seed.soldPercent() < 100 ? 75 : 300;
        Instant start = now.minus(daysBack, ChronoUnit.DAYS);

        List<int[]> tickets = new ArrayList<>(); // [investorIndex(-1 = demo), units]
        int remaining = target;
        if (demoInvestor != null && seed.demoInvestorUnits() > 0) {
            tickets.add(new int[]{-1, seed.demoInvestorUnits()});
            remaining -= seed.demoInvestorUnits();
        }
        int cursor = random.nextInt(coInvestors.size());
        while (remaining > 0) {
            int ticket = Math.min(remaining, minUnits * (1 + random.nextInt(8)) + random.nextInt(Math.max(1, minUnits)));
            int left = remaining - ticket;
            if (left > 0 && left < minUnits) {
                ticket = remaining;
            }
            tickets.add(new int[]{cursor++ % coInvestors.size(), ticket});
            remaining -= ticket;
        }

        long spanSeconds = ChronoUnit.SECONDS.between(start, now.minus(daysBack > 100 ? 120 : 2, ChronoUnit.DAYS));
        for (int i = 0; i < tickets.size(); i++) {
            int[] ticket = tickets.get(i);
            User investor = ticket[0] < 0 ? demoInvestor : coInvestors.get(ticket[0]);
            Instant at = start.plusSeconds(Math.max(0, spanSeconds) * i / Math.max(1, tickets.size()));
            if (ticket[0] < 0 && daysBack <= 100 && maturedDemoTerm) {
                // One of the demo investor's investments in an open offering has already completed its term, so the
                // balance shows money (its units go back on sale; the fully funded offerings stay fully funded).
                at = now.minus(380, ChronoUnit.DAYS);
                maturedDemoTerm = false;
            }
            subscribeConfirmed(property, investor, ticket[1], at);
        }
        if (property.getFundedAt() != null) {
            entityManager.flush();
            Instant fundedAt = now.minus(120, ChronoUnit.DAYS);
            jdbc.sql("UPDATE properties SET funded_at = ? WHERE id = ?").params(Timestamp.from(fundedAt), property.getId()).update();
        }
    }

    private void subscribeConfirmed(Property property, User investor, int units, Instant at) {
        property.reserve(units);
        BigDecimal amount = Money.times(property.getUnitPrice(), units);
        Investment investment = investmentRepository.save(new Investment(referenceGenerator.next("INV"), investor.getId(),
                property.getId(), units, property.getUnitPrice(), amount, PaymentMethod.BANK_TRANSFER, at.plus(2, ChronoUnit.DAYS)));
        investment.submitPaymentReference("UTR" + (100000000L + random.nextInt(899999999)), at.plus(3, ChronoUnit.HOURS));
        investment.confirm(null, at.plus(1, ChronoUnit.DAYS));
        property.allotReserved(units, at.plus(1, ChronoUnit.DAYS));
        Holding existing = holdingRepository.findByInvestorIdAndPropertyId(investor.getId(), property.getId()).orElse(null);
        Holding holding = existing != null ? existing : holdingRepository.save(new Holding(investor.getId(), property.getId(),
                property.getPromisedReturn(), IndianTime.dateOf(at.plus(1, ChronoUnit.DAYS)),
                IndianTime.dateOf(at.plus(1, ChronoUnit.DAYS)).plusMonths(property.getTermMonths())));
        holding.credit(units, amount);
        entityManager.flush();
        if (existing == null) {
            backdate("holdings", holding.getId(), at.plus(1, ChronoUnit.DAYS)); // earns daily returns from its allotment
        }
        backdate("investments", investment.getId(), at);
        jdbc.sql("UPDATE investments SET payment_submitted_at = ?, decided_at = ? WHERE id = ?")
                .params(Timestamp.from(at.plus(3, ChronoUnit.HOURS)), Timestamp.from(at.plus(1, ChronoUnit.DAYS)), investment.getId())
                .update();
    }

    // ------------------------------------------------------------------ valuations

    private void seedValuations(Property property, UUID adminId, Instant now) {
        LocalDate today = LocalDate.ofInstant(now, ZoneOffset.UTC);
        BigDecimal value = property.getAssetValue();
        double annualGrowth = 0.055 + random.nextDouble() * 0.03;
        for (int monthsAgo = 12; monthsAgo >= 0; monthsAgo -= 3) {
            double years = (12 - monthsAgo + 1) / 12.0;
            value = property.getAssetValue().multiply(BigDecimal.valueOf(Math.pow(1 + annualGrowth, years)))
                    .setScale(-5, RoundingMode.HALF_EVEN).setScale(2, RoundingMode.HALF_EVEN);
            valuationRepository.save(new Valuation(property.getId(), value, today.minusMonths(monthsAgo).minusDays(5),
                    monthsAgo == 0 ? "Quarterly desktop valuation" : "Independent valuation", adminId));
        }
        property.revalue(value);
    }

    // ------------------------------------------------------------------ queues, exchange, leads

    private void seedManagerQueues(Map<String, Property> bySlug, List<User> coInvestors, UUID adminId, Instant now) {
        Property crest = bySlug.get("the-crest-residence-22f");
        for (int i = 0; i < 2; i++) {
            User investor = coInvestors.get(i + 3);
            int units = crest.getMinUnits() * (2 + i);
            crest.reserve(units);
            Investment investment = investmentRepository.save(new Investment(referenceGenerator.next("INV"), investor.getId(),
                    crest.getId(), units, crest.getUnitPrice(), Money.times(crest.getUnitPrice(), units),
                    PaymentMethod.BANK_TRANSFER, now.plus(40, ChronoUnit.HOURS)));
            investment.submitPaymentReference("HDFCR52026" + (4410 + i * 7), now.minus(2 + i, ChronoUnit.HOURS));
        }
        // Signed up but hasn't finished onboarding yet — shows up on the investment desk's list.
        userService.create("siddharth.jain@example.com", randomPassword(), "Siddharth Jain", "+91 99990 12345", Role.INVESTOR);
    }

    private void seedExchange(Map<String, Property> bySlug, List<User> coInvestors) {
        for (String slug : List.of("worldmark-iii-office-floor-14", "the-magnolias-duplex-18a")) {
            Property property = bySlug.get(slug);
            List<Holding> holders = holdingRepository.findByPropertyIdAndUnitsGreaterThan(property.getId(), 0).stream()
                    .filter(h -> coInvestors.stream().anyMatch(u -> u.getId().equals(h.getInvestorId())))
                    .limit(2).toList();
            double[] premiums = {1.03, 0.985};
            for (int i = 0; i < holders.size(); i++) {
                Holding holder = holders.get(i);
                int units = Math.max(1, Math.min(holder.getUnits() / 3, 15));
                holder.lock(units);
                BigDecimal price = property.unitValue().multiply(BigDecimal.valueOf(premiums[i])).setScale(-2, RoundingMode.HALF_EVEN)
                        .setScale(2, RoundingMode.HALF_EVEN);
                listingRepository.save(new Listing(holder.getInvestorId(), property.getId(), units, price));
            }
        }
    }

    private void seedLeads() {
        leadRepository.save(new Lead("Rahul Verma", "rahul.verma@example.com", "+91 98765 43210",
                "NRI based in Dubai — interested in the Worldmark floor. Can I invest via my NRO account?", LeadType.CALLBACK));
        leadRepository.save(new Lead("Priya Nair", "priya.nair@example.com", null,
                "Would like the information memorandum for Westend Farm Estate.", LeadType.CONTACT));
    }

    // ------------------------------------------------------------------ helpers

    private static final List<String> CITIES = List.of("Delhi", "Gurugram", "Noida", "Greater Noida", "Faridabad", "Ghaziabad");
    private static final List<String> PRIORS = List.of("STOCKS", "MUTUAL_FUNDS", "GOLD", "REAL_ESTATE", "FIXED_DEPOSITS");

    private void onboard(User user, Instant now) {
        InvestorProfile.Answers answers = new InvestorProfile.Answers(ResidenceStatus.INDIAN,
                random.nextBoolean() ? "Haryana" : "Delhi (NCT)",
                LocalDate.of(1975 + random.nextInt(20), 1 + random.nextInt(12), 1 + random.nextInt(27)),
                List.of(CITIES.get(random.nextInt(2)), CITIES.get(2 + random.nextInt(4))),
                List.of(PRIORS.get(random.nextInt(2)), PRIORS.get(2 + random.nextInt(3))), null,
                InvestmentBudget.values()[random.nextInt(InvestmentBudget.values().length)]);
        investorProfileRepository.save(new InvestorProfile(user.getId(), answers, now.minus(600, ChronoUnit.DAYS)));
    }

    private void backdate(String table, UUID id, Instant at) {
        // Table names come only from the constants in this class; never from input.
        jdbc.sql("UPDATE " + table + " SET created_at = ?, updated_at = ? WHERE id = ?")
                .params(Timestamp.from(at), Timestamp.from(at), id).update();
    }

    private static String randomPassword() {
        byte[] bytes = new byte[18];
        new SecureRandom().nextBytes(bytes);
        return "Aa1" + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
