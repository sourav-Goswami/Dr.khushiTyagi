package com.mittimoney.property.domain;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PropertyRepository extends JpaRepository<Property, UUID>, JpaSpecificationExecutor<Property> {

    Optional<Property> findBySlug(String slug);

    boolean existsBySlug(String slug);

    /** Row lock used whenever unit counters change, so concurrent subscriptions can't oversell. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Property p where p.id = :id")
    Optional<Property> findByIdForUpdate(UUID id);

    List<Property> findByStatusIn(Collection<PropertyStatus> statuses);

    long countByStatusIn(Collection<PropertyStatus> statuses);

    @Query("select coalesce(sum(p.currentValuation), 0) from Property p where p.status in :statuses")
    BigDecimal sumValuationByStatusIn(Collection<PropertyStatus> statuses);

    @Query("select coalesce(avg(p.promisedReturn), 0) from Property p where p.status in :statuses")
    BigDecimal averagePromisedReturnByStatusIn(Collection<PropertyStatus> statuses);

    /** Offerings with a Hindi name or place, for translating names shown outside the catalogue (portfolio, activity…). */
    @Query("select p from Property p where p.nameHi is not null or p.localityHi is not null or p.cityHi is not null")
    List<Property> findTranslated();
}
