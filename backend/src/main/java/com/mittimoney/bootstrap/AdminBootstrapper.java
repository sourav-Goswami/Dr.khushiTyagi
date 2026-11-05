package com.mittimoney.bootstrap;

import com.mittimoney.user.application.UserService;
import com.mittimoney.user.domain.Role;
import com.mittimoney.user.domain.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

/** Ensures the platform always has an administrator. Admins can then create managers from the console. */
@Slf4j
@Order(1)
@Component
@RequiredArgsConstructor
public class AdminBootstrapper implements ApplicationRunner {

    private final BootstrapProperties properties;
    private final UserRepository userRepository;
    private final UserService userService;

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            return;
        }
        if (!StringUtils.hasText(properties.adminPassword())) {
            log.warn("No admin account exists and ADMIN_PASSWORD is not set — skipping admin bootstrap");
            return;
        }
        userService.create(properties.adminEmail(), properties.adminPassword(), properties.adminName(), null, Role.ADMIN);
        log.info("Created bootstrap admin {}", properties.adminEmail());
    }
}
