package com.mittimoney.lead.domain;

import com.mittimoney.shared.domain.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** An enquiry from the public site ("talk to the desk" / "book a call"). */
@Getter
@Entity
@Table(name = "leads")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Lead extends BaseEntity {

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String email;

    private String phone;
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeadType type;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeadStatus status;

    public Lead(String name, String email, String phone, String message, LeadType type) {
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.message = message;
        this.type = type;
        this.status = LeadStatus.NEW;
    }

    public void changeStatus(LeadStatus status) {
        this.status = status;
    }
}
