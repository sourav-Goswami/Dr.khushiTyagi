package com.mittimoney.user.web;

import com.mittimoney.shared.security.AuthenticatedUser;
import com.mittimoney.shared.web.PageRequests;
import com.mittimoney.shared.web.PageResponse;
import com.mittimoney.user.application.UserService;
import com.mittimoney.user.domain.Role;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Staff directory management. Only admins can create managers or change account status. */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public PageResponse<UserResponse> search(@RequestParam(required = false) Role role,
                                             @RequestParam(required = false) String q,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "20") int size) {
        return PageResponse.of(userService.search(role, q, PageRequests.newestFirst(page, size)), UserResponse::from);
    }

    @PostMapping("/managers")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse createManager(@AuthenticationPrincipal AuthenticatedUser admin,
                                      @Valid @RequestBody UserRequests.CreateManager request) {
        return UserResponse.from(userService.createManager(admin, request.email(), request.password(),
                request.fullName(), request.phone()));
    }

    @PatchMapping("/{id}/status")
    public UserResponse changeStatus(@AuthenticationPrincipal AuthenticatedUser admin, @PathVariable UUID id,
                                     @Valid @RequestBody UserRequests.ChangeStatus request) {
        return UserResponse.from(userService.changeStatus(admin, id, request.status()));
    }
}
