package com.mittimoney.onboarding.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface InvestorProfileRepository extends JpaRepository<InvestorProfile, UUID> {

    Optional<InvestorProfile> findByUserId(UUID userId);

    boolean existsByUserId(UUID userId);

    List<InvestorProfile> findByUserIdIn(Collection<UUID> userIds);

    long countByCompletedAtAfter(Instant since);
}
