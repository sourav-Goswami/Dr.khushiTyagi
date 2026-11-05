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

import java.time.Instant;
import java.time.LocalDate;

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

    @Enumerated(EnumType.STRING)
    @Column(name = "close_outcome")
    private LeadOutcome closeOutcome;

    @Enumerated(EnumType.STRING)
    @Column(name = "close_channel")
    private LeadChannel closeChannel;

    @Column(name = "close_note")
    private String closeNote;

    @Column(name = "follow_up_on")
    private LocalDate followUpOn;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "closed_by")
    private String closedBy;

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

    /** Closes the lead with the desk's report. Calling it again on a closed lead replaces the report. */
    public void close(LeadOutcome outcome, LeadChannel channel, String note, LocalDate followUpOn, String closedBy, Instant at) {
        this.status = LeadStatus.CLOSED;
        this.closeOutcome = outcome;
        this.closeChannel = channel;
        this.closeNote = note;
        this.followUpOn = outcome == LeadOutcome.INTERESTED_LATER ? followUpOn : null;
        this.closedBy = closedBy;
        this.closedAt = at;
    }
}
