package com.mittimoney.user.application;

import com.mittimoney.shared.audit.AuditService;
import com.mittimoney.shared.error.BusinessRuleException;
import com.mittimoney.shared.error.ConflictException;
import com.mittimoney.shared.error.NotFoundException;
import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.user.domain.Role;
import com.mittimoney.user.domain.User;
import com.mittimoney.user.domain.UserRepository;
import com.mittimoney.user.domain.UserSpecifications;
import com.mittimoney.user.domain.UserStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;
    private final ApplicationEventPublisher events;

    @Transactional(readOnly = true)
    public User get(UUID id) {
        return userRepository.findById(id).orElseThrow(() -> new NotFoundException("User"));
    }

    @Transactional
    public User registerInvestor(String email, String password, String fullName, String phone) {
        return create(email, password, fullName, phone, Role.INVESTOR);
    }

    @Transactional
    public User createManager(AuthenticatedUser admin, String email, String password, String fullName, String phone) {
        User manager = create(email, password, fullName, phone, Role.MANAGER);
        auditService.record(admin, "MANAGER_CREATED", "User", manager.getId(), manager.getEmail());
        return manager;
    }

    /** Creates any role without auditing; used by bootstrap/seed code only. */
    @Transactional
    public User create(String email, String password, String fullName, String phone, Role role) {
        PasswordPolicy.enforce(password);
        if (userRepository.existsByEmailIgnoreCase(email.trim())) {
            throw new ConflictException("EMAIL_TAKEN", "An account with this email already exists");
        }
        return userRepository.save(new User(email, passwordEncoder.encode(password), fullName, phone, role));
    }

    @Transactional
    public User updateProfile(UUID userId, String fullName, String phone) {
        User user = get(userId);
        user.updateProfile(fullName, phone);
        return user;
    }

    @Transactional
    public void changePassword(UUID userId, String currentPassword, String newPassword) {
        User user = get(userId);
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new BusinessRuleException("WRONG_PASSWORD", "Current password is incorrect");
        }
        PasswordPolicy.enforce(newPassword);
        user.changePassword(passwordEncoder.encode(newPassword));
        events.publishEvent(new UserCredentialsRevoked(userId));
    }

    @Transactional
    public User changeStatus(AuthenticatedUser admin, UUID userId, UserStatus status) {
        if (admin.id().equals(userId)) {
            throw new BusinessRuleException("SELF_STATUS_CHANGE", "You cannot change your own account status");
        }
        User user = get(userId);
        if (user.getRole() == Role.ADMIN) {
            throw new BusinessRuleException("ADMIN_IMMUTABLE", "Admin accounts cannot be disabled here");
        }
        user.changeStatus(status);
        if (status == UserStatus.DISABLED) {
            events.publishEvent(new UserCredentialsRevoked(userId));
        }
        auditService.record(admin, "USER_" + status.name(), "User", userId, user.getEmail());
        return user;
    }

    @Transactional(readOnly = true)
    public Page<User> search(Role role, String query, Pageable pageable) {
        return userRepository.findAll(UserSpecifications.matching(role, query), pageable);
    }

    /** Published when a user's existing sessions must be terminated (password change, account disabled). */
    public record UserCredentialsRevoked(UUID userId) {
    }
}
